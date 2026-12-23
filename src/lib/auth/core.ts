import "server-only";
import { cookies, headers } from "next/headers";
import { getDb } from "@/lib/db";

/**
 * Zadulmuslim's own authentication on D1 (replaces Supabase Auth).
 *  - Passwords: PBKDF2-SHA256 via WebCrypto (100k iterations, per-user salt).
 *    Hashes imported from Supabase (bcrypt) are accepted once and upgraded.
 *  - Sessions: random 256-bit token in an HttpOnly cookie; only its SHA-256
 *    is stored, so a database leak cannot be replayed as a login.
 *  - Email links (confirm / reset / email change): single-use tokens, hashed.
 */

export const SESSION_COOKIE = "zm_session";
const REMEMBER_DAYS = 90;
const SESSION_HOURS = 24; // "remember me" unticked: browser-session cookie, short server expiry
const PBKDF2_ITERATIONS = 100_000; // Workers' maximum for PBKDF2

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function randomToken(bytes = 32): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(s: string): Promise<string> {
  return b64url(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64url(salt)}$${b64url(hash)}`;
}

/** Verifies a password; `upgrade` is true when the stored hash should be replaced. */
export async function verifyPassword(password: string, stored: string | null): Promise<{ ok: boolean; upgrade: boolean }> {
  if (!stored) return { ok: false, upgrade: false };
  if (stored.startsWith("pbkdf2$")) {
    const [, iter, salt, hash] = stored.split("$");
    const got = await pbkdf2(password, fromB64url(salt!), Number(iter));
    const ok = constantTimeEqual(got, fromB64url(hash!));
    return { ok, upgrade: ok && Number(iter) < PBKDF2_ITERATIONS };
  }
  if (/^\$2[aby]\$/.test(stored)) {
    // Imported from Supabase Auth (bcrypt). Checked once, then re-hashed.
    const { compare } = await import("bcryptjs");
    const ok = await compare(password, stored);
    return { ok, upgrade: ok };
  }
  return { ok: false, upgrade: false };
}

const secureCookies = () => process.env.NODE_ENV === "production";

/** Creates a session row and sets the cookie. Returns the session id. */
export async function createSession(userId: string, remember: boolean): Promise<string> {
  const db = await getDb();
  const token = randomToken();
  const id = crypto.randomUUID();
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  const expires = new Date(Date.now() + (remember ? REMEMBER_DAYS * 864e5 : SESSION_HOURS * 36e5));
  const { error } = await db.from("sessions").insert({ id, token_hash: await sha256(token), user_id: userId, remember, user_agent: ua, expires_at: expires.toISOString() });
  if (error) throw new Error(`session: ${error.message}`);
  await db.from("users").update({ last_sign_in_at: new Date().toISOString() }).eq("id", userId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: secureCookies(), sameSite: "lax", path: "/",
    ...(remember ? { maxAge: REMEMBER_DAYS * 86400 } : {}),
  });
  return id;
}

export interface SessionRow { id: string; userId: string; email: string; expiresAt: string }

/** Reads and validates the session cookie (no writes, safe in Server Components). */
export async function readSession(): Promise<SessionRow | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length < 20) return null;
  const db = await getDb();
  const row = await db.d1
    .prepare(`SELECT s.id, s.user_id AS userId, s.expires_at AS expiresAt, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`)
    .bind(await sha256(token))
    .first<SessionRow>();
  if (!row || new Date(row.expiresAt).getTime() < Date.now()) return null;
  return row;
}

/** Ends the current session (and clears the cookie). */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await (await getDb()).from("sessions").delete().eq("token_hash", await sha256(token));
  store.delete(SESSION_COOKIE);
}

/** Signs the user out everywhere else (after a password change). */
export async function destroyOtherSessions(userId: string, keepSessionId: string | null): Promise<void> {
  const db = await getDb();
  const q = db.from("sessions").delete().eq("user_id", userId);
  await (keepSessionId ? q.neq("id", keepSessionId) : q);
}

/** Single-use token for an email link; returns the raw token to put in the URL. */
export async function issueEmailToken(userId: string, purpose: "confirm" | "reset" | "email_change", ttlMinutes: number, newEmail?: string): Promise<string> {
  const db = await getDb();
  await db.from("auth_tokens").delete().eq("user_id", userId).eq("purpose", purpose);
  const token = randomToken();
  await db.from("auth_tokens").insert({
    token_hash: await sha256(token), user_id: userId, purpose, new_email: newEmail ?? null,
    expires_at: new Date(Date.now() + ttlMinutes * 60_000).toISOString(),
  });
  return token;
}

/** Consumes an email-link token. */
export async function consumeEmailToken(token: string): Promise<{ status: "ok"; userId: string; purpose: string; newEmail: string | null } | { status: "invalid" | "expired" }> {
  const db = await getDb();
  const hash = await sha256(token);
  const { data } = await db.from("auth_tokens").select("*").eq("token_hash", hash).maybeSingle();
  if (!data) return { status: "invalid" };
  await db.from("auth_tokens").delete().eq("token_hash", hash);
  if (new Date(data.expires_at).getTime() < Date.now()) return { status: "expired" };
  return { status: "ok", userId: data.user_id, purpose: data.purpose, newEmail: data.new_email };
}

/**
 * Fixed-window rate limit stored in D1. Returns false when the limit is hit.
 * key examples: "login:email@x.com", "signup:1.2.3.4".
 */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const db = await getDb();
  const now = Date.now();
  const resetAt = new Date(now + windowSeconds * 1000).toISOString();
  const row = await db.d1
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at < ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at < ? THEN excluded.reset_at ELSE rate_limits.reset_at END
       RETURNING count`,
    )
    .bind(key, resetAt, new Date(now).toISOString(), new Date(now).toISOString())
    .first<{ count: number }>();
  return (row?.count ?? 0) <= max;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
