/**
 * A small PostgREST-style query builder over Cloudflare D1 (SQLite).
 *
 * It keeps the familiar chain the app already used –
 *   db.from("articles").select("id, title, article_categories(name_bn)").eq("status", "published").order("published_at", { ascending: false }).range(0, 9)
 * – and returns `{ data, error, count }`. Only the features the app needs are
 * implemented: column lists, to-one embeds, eq/neq/in/is/not/gt/gte/lt/lte/like/ilike,
 * or(…) with PostgREST syntax, order, range/limit, single/maybeSingle, insert/update/
 * upsert/delete with returning, exact counts, and hadith category containment.
 *
 * Values are always bound as parameters (never concatenated into SQL).
 */
import type { D1Database, D1PreparedStatement } from "./types-d1";
import { SCHEMA, type TableName, type RowOf } from "./schema";

export interface DbError { message: string; code?: string; details?: string }
const DB_DOWN = /exceeded|7500|overloaded|Network connection lost|reset because its code was updated/i;

export interface DbResult<T> { data: T; error: DbError | null; count: number | null }

type Op = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "like" | "ilike" | "in" | "is" | "not_is" | "raw";
interface Cond { sql: string; params: unknown[] }

const IDENT = /^[a-z_][a-z0-9_]*$/;
function ident(name: string): string {
  if (!IDENT.test(name)) throw new Error(`Invalid identifier: ${name}`);
  return `"${name}"`;
}

/** Converts a JS value to what D1 stores (booleans → 0/1, arrays/objects → JSON). */
function toDb(table: TableName, col: string, value: unknown): unknown {
  if (value === undefined) return null;
  const meta = SCHEMA[table];
  if (meta.json.includes(col)) return value === null ? null : JSON.stringify(value);
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  return value;
}

/** Converts a D1 row back to JS shapes (0/1 → booleans, JSON text → values). */
export function fromDb(table: TableName, row: Record<string, unknown>): Record<string, unknown> {
  const meta = SCHEMA[table];
  for (const c of meta.bool) if (c in row && row[c] !== null) row[c] = row[c] === 1 || row[c] === true;
  for (const c of meta.json) {
    if (typeof row[c] === "string") {
      try { row[c] = JSON.parse(row[c] as string); } catch { /* keep text */ }
    }
  }
  return row;
}

function mapError(e: unknown): DbError {
  const message = e instanceof Error ? e.message : String(e);
  // Keep Postgres-style codes the app checks for.
  if (/UNIQUE constraint failed/i.test(message)) return { message, code: "23505" };
  if (/FOREIGN KEY constraint failed/i.test(message)) return { message, code: "23503" };
  if (/CHECK constraint failed/i.test(message)) return { message, code: "23514" };
  if (/NOT NULL constraint failed/i.test(message)) return { message, code: "23502" };
  return { message };
}

/** Parses "a, b, alias:fk(x, y), other_table(z), *" into plain columns and embeds. */
interface Embed { alias: string; target: TableName; fk: string; columns: string[] }
function parseSelect(table: TableName, select: string): { columns: string[] | "*"; embeds: Embed[] } {
  const parts: string[] = [];
  let depth = 0, cur = "";
  for (const ch of select) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());

  const cols: string[] = [];
  let star = false;
  const embeds: Embed[] = [];
  for (const p of parts) {
    const m = p.match(/^(?:([a-z_]+):)?([a-z_]+)\((.*)\)$/s);
    if (m) {
      const [, alias, name, inner] = m;
      const rel = SCHEMA[table].relations[name!];
      if (!rel) throw new Error(`Unknown relation ${table}.${name}`);
      const innerCols = inner!.split(",").map((s) => s.trim()).filter(Boolean);
      embeds.push({ alias: alias ?? rel.defaultAlias ?? name!, target: rel.table, fk: rel.fk, columns: innerCols });
      continue;
    }
    if (p === "*") { star = true; continue; }
    const [name, alias] = p.split(":").reverse(); // "alias:col" not used for plain columns
    cols.push(alias ? `${ident(name!)} AS ${ident(alias)}` : name!);
  }
  return { columns: star ? "*" : cols, embeds };
}

export class QueryBuilder<T = Record<string, unknown>, Res = T[] | null> implements PromiseLike<DbResult<Res>> {
  private mode: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectStr = "*";
  private returning: string | null = null;
  private conds: Cond[] = [];
  private orders: string[] = [];
  private lim: number | null = null;
  private off = 0;
  private countMode: "exact" | null = null;
  private headOnly = false;
  private singleMode: "single" | "maybe" | null = null;
  private payload: Record<string, unknown>[] = [];
  private conflict: string[] = [];
  private ignoreDup = false;

  constructor(private readonly d1: D1Database, private readonly table: TableName) {
    ident(table);
  }

  // ── verbs ──
  select(columns = "*", opts: { count?: "exact" | "planned" | "estimated"; head?: boolean } = {}): this {
    if (this.mode === "select") {
      this.selectStr = columns;
      if (opts.count) this.countMode = "exact";
      if (opts.head) this.headOnly = true;
    } else {
      this.returning = columns; // insert/update/upsert/delete … .select()
    }
    return this;
  }
  insert(rows: Partial<T> | Partial<T>[]): this {
    this.mode = "insert";
    this.payload = (Array.isArray(rows) ? rows : [rows]) as Record<string, unknown>[];
    return this;
  }
  upsert(rows: Partial<T> | Partial<T>[], opts: { onConflict?: string; ignoreDuplicates?: boolean } = {}): this {
    this.mode = "upsert";
    this.payload = (Array.isArray(rows) ? rows : [rows]) as Record<string, unknown>[];
    this.conflict = (opts.onConflict ?? SCHEMA[this.table].pk.join(",")).split(",").map((s) => s.trim());
    this.ignoreDup = Boolean(opts.ignoreDuplicates);
    return this;
  }
  update(values: Partial<T>, opts: { count?: "exact" } = {}): this {
    this.mode = "update";
    if (opts.count) this.countMode = "exact";
    this.payload = [values as Record<string, unknown>];
    return this;
  }
  delete(opts: { count?: "exact" } = {}): this {
    this.mode = "delete";
    if (opts.count) this.countMode = "exact";
    return this;
  }

  // ── filters ──
  private add(col: string, op: Op, value: unknown): this {
    const c = ident(col);
    const v = (x: unknown) => toDb(this.table, col, x);
    switch (op) {
      case "eq": this.conds.push({ sql: `${c} = ?`, params: [v(value)] }); break;
      case "neq": this.conds.push({ sql: `(${c} IS NULL OR ${c} <> ?)`, params: [v(value)] }); break;
      case "gt": this.conds.push({ sql: `${c} > ?`, params: [v(value)] }); break;
      case "gte": this.conds.push({ sql: `${c} >= ?`, params: [v(value)] }); break;
      case "lt": this.conds.push({ sql: `${c} < ?`, params: [v(value)] }); break;
      case "lte": this.conds.push({ sql: `${c} <= ?`, params: [v(value)] }); break;
      case "like":
      case "ilike": this.conds.push({ sql: `${c} LIKE ? ESCAPE '\\'`, params: [value] }); break;
      case "in": {
        const arr = (value as unknown[]).map(v);
        if (!arr.length) this.conds.push({ sql: "0", params: [] });
        else this.conds.push({ sql: `${c} IN (${arr.map(() => "?").join(",")})`, params: arr });
        break;
      }
      case "is": this.conds.push({ sql: value === null ? `${c} IS NULL` : `${c} = ?`, params: value === null ? [] : [v(value)] }); break;
      case "not_is": this.conds.push({ sql: value === null ? `${c} IS NOT NULL` : `${c} <> ?`, params: value === null ? [] : [v(value)] }); break;
    }
    return this;
  }
  eq(col: string, value: unknown) { return this.add(col, "eq", value); }
  neq(col: string, value: unknown) { return this.add(col, "neq", value); }
  gt(col: string, value: unknown) { return this.add(col, "gt", value); }
  gte(col: string, value: unknown) { return this.add(col, "gte", value); }
  lt(col: string, value: unknown) { return this.add(col, "lt", value); }
  lte(col: string, value: unknown) { return this.add(col, "lte", value); }
  like(col: string, pattern: string) { return this.add(col, "like", pattern); }
  ilike(col: string, pattern: string) { return this.add(col, "ilike", pattern); }
  in(col: string, values: readonly unknown[]) { return this.add(col, "in", values); }
  is(col: string, value: null | boolean) { return this.add(col, "is", value); }
  not(col: string, op: "is" | "eq", value: unknown) { return op === "is" ? this.add(col, "not_is", value) : this.neq(col, value); }
  match(obj: Record<string, unknown>) { for (const [k, v] of Object.entries(obj)) this.eq(k, v); return this; }

  /** Hadith category arrays (stored as a lookup table). */
  contains(col: string, values: readonly unknown[]) {
    if (this.table === "hadiths" && col === "categories") {
      for (const v of values) this.conds.push({ sql: `"id" IN (SELECT hadith_id FROM hadith_category_map WHERE category_id = ?)`, params: [v] });
      return this;
    }
    throw new Error(`contains() not supported on ${this.table}.${col}`);
  }
  overlaps(col: string, values: readonly unknown[]) {
    if (this.table === "hadiths" && col === "categories") {
      if (!values.length) { this.conds.push({ sql: "0", params: [] }); return this; }
      this.conds.push({ sql: `"id" IN (SELECT hadith_id FROM hadith_category_map WHERE category_id IN (${values.map(() => "?").join(",")}))`, params: [...values] });
      return this;
    }
    throw new Error(`overlaps() not supported on ${this.table}.${col}`);
  }

  /** PostgREST `or` syntax: "title.ilike.%x%,status.eq.pending,and(a.eq.1,b.lt.2)". */
  or(expr: string) {
    const parsed = this.parseLogic(expr, "OR");
    if (parsed) this.conds.push(parsed);
    return this;
  }
  private splitTop(s: string): string[] {
    const out: string[] = [];
    let depth = 0, cur = "";
    for (const ch of s) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  private parseLogic(expr: string, joiner: "OR" | "AND"): Cond | null {
    const parts = this.splitTop(expr).map((p) => p.trim()).filter(Boolean);
    const sqls: string[] = [];
    const params: unknown[] = [];
    for (const p of parts) {
      const group = p.match(/^(and|or)\((.*)\)$/s);
      if (group) {
        const inner = this.parseLogic(group[2]!, group[1] === "and" ? "AND" : "OR");
        if (inner) { sqls.push(inner.sql); params.push(...inner.params); }
        continue;
      }
      const m = p.match(/^([a-z_][a-z0-9_]*)\.(eq|neq|gt|gte|lt|lte|like|ilike|is)\.(.*)$/s);
      if (!m) throw new Error(`Unsupported filter: ${p}`);
      const [, col, op, raw] = m;
      const c = ident(col!);
      const val = raw === "null" ? null : raw === "true" ? true : raw === "false" ? false : raw;
      const v = toDb(this.table, col!, val);
      if (op === "is") sqls.push(val === null ? `${c} IS NULL` : `${c} = ?`), val !== null && params.push(v);
      else if (op === "like" || op === "ilike") { sqls.push(`${c} LIKE ?`); params.push(String(raw).replace(/\*/g, "%")); }
      else {
        const sym = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" }[op as "eq"];
        sqls.push(`${c} ${sym} ?`);
        params.push(v);
      }
    }
    if (!sqls.length) return null;
    return { sql: `(${sqls.join(` ${joiner} `)})`, params };
  }

  // ── modifiers ──
  order(col: string, opts: { ascending?: boolean; nullsFirst?: boolean } = {}) {
    const dir = opts.ascending === false ? "DESC" : "ASC";
    const nulls = opts.nullsFirst === undefined ? "" : opts.nullsFirst ? " NULLS FIRST" : " NULLS LAST";
    this.orders.push(`${ident(col)} ${dir}${nulls}`);
    return this;
  }
  limit(n: number) { this.lim = n; return this; }
  range(from: number, to: number) { this.off = from; this.lim = to - from + 1; return this; }
  single(): QueryBuilder<T, T | null> { this.singleMode = "single"; return this as unknown as QueryBuilder<T, T | null>; }
  maybeSingle(): QueryBuilder<T, T | null> { this.singleMode = "maybe"; return this as unknown as QueryBuilder<T, T | null>; }

  // ── execution ──
  private where(): { sql: string; params: unknown[] } {
    if (!this.conds.length) return { sql: "", params: [] };
    return { sql: ` WHERE ${this.conds.map((c) => c.sql).join(" AND ")}`, params: this.conds.flatMap((c) => c.params) };
  }

  private columnsSql(select: string): { sql: string; embeds: Embed[]; extra: string[] } {
    const { columns, embeds } = parseSelect(this.table, select);
    // Embeds need their FK column even if not selected; it is removed afterwards.
    const extra: string[] = [];
    if (columns !== "*") for (const e of embeds) if (!columns.includes(e.fk)) { columns.push(e.fk); extra.push(e.fk); }
    const sql = columns === "*" ? "*" : columns.map((c) => (c.includes(" AS ") ? c : ident(c))).join(", ");
    return { sql, embeds, extra };
  }

  private async attachEmbeds(rows: Record<string, unknown>[], embeds: Embed[], extra: string[]) {
    for (const e of embeds) {
      const ids = [...new Set(rows.map((r) => r[e.fk]).filter((v) => v !== null && v !== undefined))];
      const map = new Map<unknown, Record<string, unknown>>();
      if (ids.length) {
        const pk = SCHEMA[e.target].pk[0]!;
        const cols = e.columns.includes("*") ? "*" : [...new Set([pk, ...e.columns])].map(ident).join(", ");
        for (let i = 0; i < ids.length; i += 90) {
          const chunk = ids.slice(i, i + 90);
          const res = await this.d1.prepare(`SELECT ${cols} FROM ${ident(e.target)} WHERE ${ident(pk)} IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all();
          for (const r of res.results as Record<string, unknown>[]) map.set(r[pk], fromDb(e.target, r));
        }
      }
      for (const r of rows) {
        const found = map.get(r[e.fk]);
        if (found && !e.columns.includes("*") && !e.columns.includes(SCHEMA[e.target].pk[0]!)) {
          const copy = { ...found };
          delete copy[SCHEMA[e.target].pk[0]!];
          r[e.alias] = copy;
        } else r[e.alias] = found ?? null;
      }
    }
    for (const r of rows) for (const c of extra) delete r[c];
  }

  private async run(): Promise<DbResult<any>> {
    try {
      const t = ident(this.table);
      const meta = SCHEMA[this.table];
      let rows: Record<string, unknown>[] = [];
      let count: number | null = null;

      if (this.mode === "select") {
        const w = this.where();
        if (this.countMode) {
          const c = await this.d1.prepare(`SELECT count(*) AS n FROM ${t}${w.sql}`).bind(...w.params).first<{ n: number }>();
          count = c?.n ?? 0;
        }
        if (this.headOnly) return { data: null, error: null, count };
        const { sql: cols, embeds, extra } = this.columnsSql(this.selectStr);
        let sql = `SELECT ${cols} FROM ${t}${w.sql}`;
        if (this.orders.length) sql += ` ORDER BY ${this.orders.join(", ")}`;
        const limit = this.singleMode ? 2 : this.lim;
        if (limit !== null) sql += ` LIMIT ${Math.max(0, Math.floor(limit))}`;
        if (this.off) sql += `${limit === null ? " LIMIT -1" : ""} OFFSET ${Math.max(0, Math.floor(this.off))}`;
        const res = await this.d1.prepare(sql).bind(...w.params).all();
        rows = (res.results as Record<string, unknown>[]).map((r) => fromDb(this.table, r));
        if (embeds.length) await this.attachEmbeds(rows, embeds, extra);
      } else {
        const now = new Date().toISOString();
        const statements: D1PreparedStatement[] = [];
        if (this.mode === "insert" || this.mode === "upsert") {
          for (const raw of this.payload) {
            const row: Record<string, unknown> = { ...raw };
            if (meta.uuidPk && row[meta.pk[0]!] === undefined) row[meta.pk[0]!] = crypto.randomUUID();
            const cols = Object.keys(row).filter((k) => row[k] !== undefined);
            const placeholders = cols.map(() => "?").join(",");
            let sql = `INSERT INTO ${t} (${cols.map(ident).join(",")}) VALUES (${placeholders})`;
            if (this.mode === "upsert") {
              const upd = cols.filter((c) => !this.conflict.includes(c));
              if (meta.hasUpdatedAt && !cols.includes("updated_at")) upd.push("updated_at");
              sql += ` ON CONFLICT (${this.conflict.map(ident).join(",")}) DO ${
                this.ignoreDup || !upd.length ? "NOTHING" : `UPDATE SET ${upd.map((c) => (c === "updated_at" && !cols.includes(c) ? `"updated_at" = '${now}'` : `${ident(c)} = excluded.${ident(c)}`)).join(", ")}`
              }`;
            }
            if (this.returning !== null) sql += ` RETURNING *`;
            statements.push(this.d1.prepare(sql).bind(...cols.map((c) => toDb(this.table, c, row[c]))));
          }
        } else if (this.mode === "update") {
          const values: Record<string, unknown> = { ...this.payload[0] };
          if (meta.hasUpdatedAt && values.updated_at === undefined) values.updated_at = now;
          const cols = Object.keys(values).filter((k) => values[k] !== undefined);
          const w = this.where();
          if (!w.sql) throw new Error("update() without a filter is not allowed");
          let sql = `UPDATE ${t} SET ${cols.map((c) => `${ident(c)} = ?`).join(", ")}${w.sql}`;
          if (this.returning !== null) sql += ` RETURNING *`;
          statements.push(this.d1.prepare(sql).bind(...cols.map((c) => toDb(this.table, c, values[c])), ...w.params));
        } else {
          const w = this.where();
          if (!w.sql) throw new Error("delete() without a filter is not allowed");
          let sql = `DELETE FROM ${t}${w.sql}`;
          if (this.returning !== null) sql += ` RETURNING *`;
          statements.push(this.d1.prepare(sql).bind(...w.params));
        }
        const results = statements.length === 1 ? [await statements[0]!.all()] : await this.d1.batch(statements);
        if (this.countMode) count = results.reduce((n, r) => n + Number((r.meta as { changes?: number } | undefined)?.changes ?? 0), 0);
        rows = results.flatMap((r) => (r.results ?? []) as Record<string, unknown>[]).map((r) => fromDb(this.table, r));
        if (this.returning !== null && this.returning !== "*") {
          const { columns, embeds } = parseSelect(this.table, this.returning);
          if (embeds.length) await this.attachEmbeds(rows, embeds, []);
          if (columns !== "*") {
            const keep = new Set([...columns.map((c) => c.split(" AS ").pop()!.replace(/"/g, "")), ...embeds.map((e) => e.alias)]);
            rows = rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => keep.has(k))));
          }
        }
        if (this.returning === null) return { data: null, error: null, count };
      }

      if (this.singleMode) {
        if (rows.length > 1) return { data: null, error: { message: "Multiple rows returned", code: "PGRST116" }, count };
        if (!rows.length) return this.singleMode === "maybe" ? { data: null, error: null, count } : { data: null, error: { message: "No rows returned", code: "PGRST116" }, count };
        return { data: rows[0], error: null, count };
      }
      return { data: rows, error: null, count };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(`[db] ${this.mode} ${this.table}:`, msg);
      // When the database itself is unavailable (daily limit, outage) a read must
      // fail loudly: returning "no rows" would turn every page into a false 404.
      if (this.mode === "select" && DB_DOWN.test(msg)) throw new Error("ডাটাবেস সাময়িকভাবে বন্ধ: " + msg);
      return { data: null, error: mapError(e), count: null };
    }
  }

  then<R1 = DbResult<Res>, R2 = never>(onfulfilled?: ((v: DbResult<Res>) => R1 | PromiseLike<R1>) | null, onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null): PromiseLike<R1 | R2> {
    return (this.run() as Promise<DbResult<Res>>).then(onfulfilled, onrejected);
  }
}

export class Db {
  constructor(readonly d1: D1Database) {}
  /** Rows are typed by table; embedded relations (and aliases) are typed loosely. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from<N extends TableName>(table: N): QueryBuilder<RowOf<N> & Record<string, any>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new QueryBuilder<RowOf<N> & Record<string, any>>(this.d1, table);
  }
}
