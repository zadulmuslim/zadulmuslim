"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { REPORT_REASONS, type ReportReason } from "@/config/reports";
import { cn } from "@/lib/utils";

type Reason = { value: string; label: string; hint?: string };

/** A pop-up to report a problem: pick a reason, add details, send. Stays on the page. */
export function ReportDialog({ open, onClose, title = "সমস্যা জানান", subtitle, reasons = REPORT_REASONS as readonly Reason[], onSubmit }: {
  open: boolean; onClose: () => void; title?: string; subtitle?: string; reasons?: readonly Reason[];
  onSubmit: (reason: string, details: string) => Promise<string | null>;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { if (open) { setReason(null); setDetails(""); setError(null); setDone(false); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;

  async function send() {
    if (!reason || busy) return;
    if (reason === "other" && !details.trim()) { setError("সমস্যাটি সংক্ষেপে লিখুন।"); return; }
    setBusy(true); setError(null);
    const err = await onSubmit(reason, details.trim());
    setBusy(false);
    if (err) setError(err); else setDone(true);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="rd-title" className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-2xl">
        <div className="flex items-center gap-3 border-b px-5 py-3.5">
          <span className="grid size-9 place-items-center rounded-full bg-[#fdf0ef] text-[#c0392b]"><Flag className="size-[18px]" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 id="rd-title" className="text-[17px] font-bold text-[#0d3550]">{title}</h2>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        {done ? (
          <div className="px-6 py-8 text-center">
            <CheckCircle2 className="mx-auto size-12 text-[#2f9e6b]" aria-hidden />
            <p className="mt-3 text-lg font-bold text-[#0d3550]">জাযাকাল্লাহু খাইরান</p>
            <p className="mt-1 text-sm text-muted-foreground">আপনার রিপোর্ট পৌঁছেছে। সম্পাদকমণ্ডলী দেখে প্রয়োজনীয় সংশোধন করবেন, ইনশাআল্লাহ।</p>
            <button type="button" onClick={onClose} className="mt-5 h-10 rounded-full bg-primary px-6 text-sm font-semibold text-white">ঠিক আছে</button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <p className="text-sm font-semibold text-[#0d3550]">কী সমস্যা দেখছেন?</p>
              <div role="radiogroup" className="mt-2 divide-y overflow-hidden rounded-xl border">
                {reasons.map((r) => (
                  <label key={r.value} className={cn("flex cursor-pointer items-center gap-3 px-3.5 py-2.5", reason === r.value ? "bg-[#e7f3fa]" : "hover:bg-muted/60")}>
                    <input type="radio" name="report-reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="size-4 accent-[#0b5f8a]" />
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-semibold text-foreground">{r.label}</span>
                      {r.hint && <span className="block text-xs text-muted-foreground">{r.hint}</span>}
                    </span>
                  </label>
                ))}
              </div>
              <label htmlFor="rd-details" className="mt-4 block text-sm font-semibold text-[#0d3550]">বিস্তারিত {reason === "other" ? "" : <span className="font-normal text-muted-foreground">(ঐচ্ছিক)</span>}</label>
              <textarea id="rd-details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1500} rows={3} placeholder="কোথায় কী ভুল, সঠিকটা কী হতে পারে, সূত্রসহ লিখলে ভালো হয়।" className="mt-1.5 w-full resize-none rounded-xl border px-3.5 py-2.5 text-[15px] focus:border-primary focus:outline-none" />
              {error && <p role="alert" className="mt-2 rounded-lg bg-[#fdf0ef] px-3 py-2 text-[13px] text-[#a1352b]">{error}</p>}
            </div>
            <div className="flex gap-2 border-t px-5 py-3">
              <button type="button" onClick={onClose} className="h-10 flex-1 rounded-full border text-sm font-semibold text-[#0d3550] hover:bg-muted">বাতিল</button>
              <button type="button" onClick={send} disabled={!reason || busy} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-semibold text-white disabled:bg-[#c9d3da]">
                {busy && <Loader2 className="size-4 animate-spin" />}রিপোর্ট পাঠান
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Flag button that reports the current page (or a post on it) without leaving it. */
export function ReportPageButton({ type, id, title, className }: { type: string; id?: string | number; title?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="ভুল বা সমস্যা জানান" title="ভুল বা সমস্যা জানান" className={className ?? "grid size-9 place-items-center rounded-full hover:bg-muted hover:text-foreground"}><Flag className="size-[18px]" /></button>
      <ReportDialog
        open={open}
        onClose={() => setOpen(false)}
        subtitle={title}
        onSubmit={async (reason, details) => {
          try {
            const res = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, id: id != null ? String(id) : undefined, page: pathname, title: title ?? document.title, reason: reason as ReportReason, details }) });
            if (res.ok) return null;
            return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "পাঠানো যায়নি, আবার চেষ্টা করুন।";
          } catch { return "ইন্টারনেট সংযোগ দেখুন।"; }
        }}
      />
    </>
  );
}
