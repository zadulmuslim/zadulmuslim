import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Flag, MessagesSquare } from "lucide-react";
import { requireRole } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { AdminTabs, EmptyState } from "@/components/admin/admin-tabs";
import { Pagination } from "@/components/admin/pagination";
import { ReportActions } from "@/components/admin/report-actions";
import { REPORT_REASONS, REPORT_REASON_LABEL, REPORT_TARGETS, type ReportReason } from "@/config/reports";
import { cn, toBnDigits } from "@/lib/utils";

export const metadata: Metadata = { title: "রিপোর্ট" };
const PAGE_SIZE = 20;
const FILTERS = [
  { value: "open", label: "খোলা" },
  { value: "new", label: "নতুন" },
  { value: "reviewing", label: "দেখা হচ্ছে" },
  { value: "resolved", label: "সমাধান হয়েছে" },
  { value: "dismissed", label: "প্রযোজ্য নয়" },
  { value: "all", label: "সব" },
] as const;
const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "নতুন", cls: "bg-[#fdf0ef] text-[#a1352b]" },
  reviewing: { label: "দেখা হচ্ছে", cls: "bg-[#fbf3e2] text-[#7a520f]" },
  resolved: { label: "সমাধান হয়েছে", cls: "bg-[#e6f4ec] text-[#1f6b45]" },
  dismissed: { label: "প্রযোজ্য নয়", cls: "bg-muted text-muted-foreground" },
};
type Row = { id: string; target_type: string; target_id: string | null; page_url: string; page_title: string | null; reason: ReportReason; details: string | null; status: string; admin_note: string | null; created_at: string; handled_at: string | null; reporter: string | null; handler: string | null };

export default async function ReportsAdmin({ searchParams }: { searchParams: Promise<{ f?: string; reason?: string; page?: string }> }) {
  await requireRole("editor", "/admin/reports");
  const sp = await searchParams;
  const f = FILTERS.some((x) => x.value === sp.f) ? sp.f! : "open";
  const reason = REPORT_REASONS.some((r) => r.value === sp.reason) ? sp.reason! : null;
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await getDb();

  const where: string[] = [], args: unknown[] = [];
  if (f === "open") where.push("r.status IN ('new', 'reviewing')");
  else if (f !== "all") { where.push("r.status = ?"); args.push(f); }
  if (reason) { where.push("r.reason = ?"); args.push(reason); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [list, total, counts, reportedComments] = await Promise.all([
    db.d1.prepare(`SELECT r.*, pr.display_name AS reporter, ph.display_name AS handler FROM content_reports r LEFT JOIN profiles pr ON pr.id = r.reporter_id LEFT JOIN profiles ph ON ph.id = r.handled_by ${w} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE).all<Row>(),
    db.d1.prepare(`SELECT COUNT(*) AS n FROM content_reports r ${w}`).bind(...args).first<{ n: number }>(),
    db.d1.prepare("SELECT status, COUNT(*) AS n FROM content_reports GROUP BY status").all<{ status: string; n: number }>(),
    db.d1.prepare("SELECT COUNT(DISTINCT comment_id) AS n FROM comment_reports").first<{ n: number }>(),
  ]);
  const rows = list.results ?? [];
  const c = Object.fromEntries((counts.results ?? []).map((x) => [x.status, x.n])) as Record<string, number>;
  const when = (iso: string) => new Date(iso).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  const href = (o: { f?: string; reason?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const ff = o.f ?? f, rr = o.reason === undefined ? reason : o.reason;
    if (ff !== "open") p.set("f", ff);
    if (rr) p.set("reason", rr);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    const s = p.toString();
    return `/admin/reports${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader title="রিপোর্ট" count={total?.n ?? 0} description="পাঠকেরা কোনো পাতায় ভুল বা সমস্যা জানালে এখানে আসে। দেখে সমাধান করুন, নোট রাখুন।" />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "নতুন", n: c.new ?? 0, cls: "text-[#a1352b]" },
          { label: "দেখা হচ্ছে", n: c.reviewing ?? 0, cls: "text-[#7a520f]" },
          { label: "সমাধান হয়েছে", n: c.resolved ?? 0, cls: "text-[#1f6b45]" },
        ].map((x) => (
          <div key={x.label} className="surface px-4 py-3">
            <p className="text-xs text-muted-foreground">{x.label}</p>
            <p className={cn("text-2xl font-bold", x.cls)}>{toBnDigits(x.n)}</p>
          </div>
        ))}
        <Link href="/admin/comments?f=reported" className="surface px-4 py-3 hover:border-primary/40">
          <p className="flex items-center gap-1 text-xs text-muted-foreground"><MessagesSquare className="size-3.5" />রিপোর্ট হওয়া মন্তব্য</p>
          <p className="text-2xl font-bold text-primary">{toBnDigits(reportedComments?.n ?? 0)}</p>
        </Link>
      </div>

      <AdminTabs active={f} className="mb-3" tabs={FILTERS.map((x) => ({ value: x.value, label: x.label, href: href({ f: x.value, page: 1 }), count: x.value === "new" ? c.new ?? 0 : x.value === "open" ? (c.new ?? 0) + (c.reviewing ?? 0) : undefined, alert: x.value === "new" }))} />
      <div className="-mx-3 mb-4 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ reason: null, page: 1 })} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-semibold", !reason ? "bg-[#0d3550] text-white" : "bg-muted hover:bg-secondary")}>সব কারণ</Link>
        {REPORT_REASONS.map((r) => (
          <Link key={r.value} href={href({ reason: r.value, page: 1 })} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-semibold", reason === r.value ? "bg-[#0d3550] text-white" : "bg-muted hover:bg-secondary")}>{r.label}</Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Flag} title="এই তালিকায় কোনো রিপোর্ট নেই" text="পাঠক কোনো পাতায় ভুল জানালে এখানে দেখাবে।" />
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const st = STATUS[r.status] ?? STATUS.new!;
            return (
              <li key={r.id} className={cn("surface p-4", r.status === "new" && "border-l-4 border-l-[#c0392b]")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-[#0d3550]">
                      <Flag className="size-4 text-[#c0392b]" aria-hidden />{REPORT_REASON_LABEL[r.reason] ?? r.reason}
                      <span className="rounded bg-[#e7f3fa] px-1.5 py-px text-[11px] font-semibold text-primary">{REPORT_TARGETS[r.target_type] ?? r.target_type}</span>
                    </p>
                    <Link href={r.page_url} target="_blank" className="mt-1 inline-flex max-w-full items-center gap-1 text-sm text-primary hover:underline">
                      <span className="truncate">{r.page_title || r.page_url}</span><ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">{r.reporter ?? "অতিথি পাঠক"} · {when(r.created_at)}</p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", st.cls)}>{st.label}</span>
                </div>
                {r.details && <p className="mt-3 whitespace-pre-line break-words rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">{r.details}</p>}
                {r.admin_note && <p className="mt-2 rounded-lg border border-dashed px-3 py-2 text-[13px]"><span className="font-semibold">নোট{r.handler ? ` (${r.handler})` : ""}:</span> {r.admin_note}</p>}
                <div className="mt-3"><ReportActions id={r.id} status={r.status} /></div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} pageCount={Math.ceil((total?.n ?? 0) / PAGE_SIZE)} total={total?.n ?? 0} pageSize={PAGE_SIZE} makeHref={(n) => href({ page: n })} />
    </>
  );
}
