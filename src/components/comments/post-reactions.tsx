"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useViewer } from "@/components/layout/viewer";
import { useDialog } from "@/components/ui/dialogs";
import Link from "next/link";
import { Check, Copy, Flag, MessageSquare, Share2, ThumbsUp } from "lucide-react";
import { REACTION_META as R, REACTION_ORDER, ReactionBadge, type Reaction } from "@/components/comments/reaction-icons";
import { cn, toBnDigits } from "@/lib/utils";

type TargetType = "question" | "article" | "hadith" | "lecture";
type Counts = Partial<Record<Reaction, number>>;

/** Facebook-style reactions for a whole post. Updates instantly; the server is told in the background. */
export function PostReactions({ type, id, title }: { type: TargetType; id: string | number; title?: string }) {
  const targetId = String(id);
  const viewer = useViewer();
  const dialog = useDialog();
  const pathname = usePathname();
  const [counts, setCounts] = useState<Counts>({});
  const [mine, setMine] = useState<Reaction | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [pop, setPop] = useState(false);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/reactions?type=${type}&id=${encodeURIComponent(targetId)}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setCounts(data.counts ?? {});
      setMine(data.mine ?? null);
    } finally {
      setReady(true);
    }
  }, [type, targetId]);

  useEffect(() => {
    if (viewer.status !== "loading") void load();
  }, [viewer.status, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pick = async (kind: Reaction | null) => {
    setOpen(false);
    if (viewer.status !== "signed-in") {
      if (await dialog.confirm({ title: "লগইন প্রয়োজন", message: "প্রতিক্রিয়া জানাতে লগইন করুন।", confirmText: "লগইন করুন" })) {
        window.location.href = `/login?next=${encodeURIComponent(pathname)}`;
      }
      return;
    }
    // Optimistic update.
    const prev = mine;
    setCounts((c) => {
      const n = { ...c };
      if (prev) n[prev] = Math.max(0, (n[prev] ?? 1) - 1);
      if (kind) n[kind] = (n[kind] ?? 0) + 1;
      return n;
    });
    setMine(kind);
    if (kind) { setPop(true); setTimeout(() => setPop(false), 300); }

    const my = ++seq.current;
    try {
      const res = await fetch("/api/reactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, id: targetId, kind }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
    } catch (e) {
      if (my === seq.current) {
        void load(); // resync with the server's truth
        void dialog.alert({ title: "সম্ভব হয়নি", message: e instanceof Error && e.message ? e.message : "আবার চেষ্টা করুন।" });
      }
    }
  };

  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const top = (Object.entries(counts) as [Reaction, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  const meta = mine ? R[mine] : null;
  const summary = !total ? null : mine ? (total === 1 ? "আপনি" : `আপনি ও আরও ${toBnDigits(total - 1)} জন`) : `${toBnDigits(total)} জন`;

  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-2 px-4 py-1.5 text-sm text-muted-foreground sm:px-6">
        {total > 0 ? (
          <span
            className="flex items-center gap-1.5"
            title={(Object.entries(counts) as [Reaction, number][]).filter(([, n]) => n > 0).map(([k, n]) => `${R[k].label} ${toBnDigits(n)}`).join(", ")}
          >
            <span className="flex -space-x-1">
              {top.map((k) => <ReactionBadge key={k} kind={k} size={20} className="ring-2 ring-card" />)}
            </span>
            {summary}
          </span>
        ) : <span className="text-[13px]">প্রথম প্রতিক্রিয়াটি আপনার হোক</span>}
        <span className="flex items-center gap-0.5">
          <ShareMenu title={title} />
          <Link href={`/contact?topic=correction&page=${encodeURIComponent(pathname)}`} aria-label="ভুল জানান" title="এই পাতায় কোনো ভুল চোখে পড়লে জানান" className="grid size-9 place-items-center rounded-full hover:bg-muted hover:text-foreground"><Flag className="size-[18px]" /></Link>
        </span>
      </div>
      <div className="mx-4 border-t sm:mx-6" />
      <div className="grid grid-cols-2 gap-1 px-2 py-1 sm:px-4">
        <div
          ref={wrap}
          className="relative"
          onMouseEnter={() => { clear(); timer.current = setTimeout(() => setOpen(true), 300); }}
          onMouseLeave={() => { clear(); timer.current = setTimeout(() => setOpen(false), 250); }}
        >
          {open && (
            <div role="toolbar" aria-label="প্রতিক্রিয়া" className="absolute bottom-full left-0 z-30 mb-1 flex gap-0.5 rounded-full bg-card p-1 shadow-[0_2px_12px_rgba(0,0,0,0.12)] ring-1 ring-border">
              {REACTION_ORDER.map((k) => (
                <button
                  key={k}
                  type="button"
                  title={R[k].label}
                  aria-label={R[k].label}
                  onClick={() => void pick(mine === k ? null : k)}
                  className={cn("group relative grid size-11 place-items-center rounded-full transition-transform duration-100 hover:-translate-y-1 hover:scale-125", mine === k && "bg-primary/10")}
                >
                  <ReactionBadge kind={k} size={36} />
                  <span className="pointer-events-none absolute -top-7 hidden whitespace-nowrap rounded-full bg-[#0d3550]/90 px-2 py-0.5 text-[11px] font-semibold text-white group-hover:block">{R[k].label}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={!ready}
            aria-pressed={Boolean(mine)}
            className={cn("flex w-full select-none items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted disabled:opacity-60", meta?.text)}
            onTouchStart={() => { longPressed.current = false; clear(); timer.current = setTimeout(() => { longPressed.current = true; setOpen(true); }, 350); }}
            onTouchEnd={clear}
            onTouchMove={clear}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (longPressed.current) { longPressed.current = false; return; }
              clear();
              void pick(mine ? null : "like");
            }}
          >
            <span className={cn("transition-transform", pop && "scale-125")}>{mine ? <ReactionBadge kind={mine} size={22} /> : <ThumbsUp className="size-5" strokeWidth={1.8} />}</span>
            {meta ? meta.label : "লাইক"}
          </button>
        </div>
        <a href="#comments" className="flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted">
          <MessageSquare className="size-5" strokeWidth={1.8} aria-hidden />
          মন্তব্য
        </a>
      </div>
    </div>
  );
}

/** Share icon with a small menu: WhatsApp, Facebook, copy link, or the phone's share sheet. */
function ShareMenu({ title }: { title?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const url = () => window.location.href.split("#")[0]!;
  const t = () => title ?? document.title;
  const item = "flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-foreground hover:bg-muted";
  const svg = (d: string, color: string) => <svg viewBox="0 0 24 24" className="size-4" fill={color} aria-hidden><path d={d} /></svg>;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="শেয়ার করুন" title="শেয়ার করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted hover:text-foreground"><Share2 className="size-[18px]" /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 overflow-hidden rounded-xl bg-card py-1 shadow-[0_2px_12px_rgba(0,0,0,0.14)] ring-1 ring-border">
          <a role="menuitem" className={item} href={`https://wa.me/?text=${encodeURIComponent(`${t()} ${url()}`)}`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            {svg("M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z", "#25D366")}WhatsApp
          </a>
          <a role="menuitem" className={item} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            {svg("M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z", "#1877F2")}Facebook
          </a>
          <button role="menuitem" type="button" className={item} onClick={async () => { try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => { setCopied(false); setOpen(false); }, 1200); } catch {} }}>
            {copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Copy className="size-4 text-primary" />}{copied ? "লিংক কপি হয়েছে" : "লিংক কপি করুন"}
          </button>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button role="menuitem" type="button" className={item} onClick={() => { setOpen(false); void navigator.share({ title: t(), url: url() }).catch(() => undefined); }}>
              <Share2 className="size-4 text-primary" />অন্যভাবে শেয়ার
            </button>
          )}
        </div>
      )}
    </div>
  );
}
