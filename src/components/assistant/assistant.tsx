"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, BookOpen, Check, ChevronDown, Copy, Mic, Pause, Play, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { speak, stopAll } from "@/components/reading/arabic-tools";
import { useViewer } from "@/components/layout/viewer";
import { useDialog } from "@/components/ui/dialogs";
import { cn, toBnDigits } from "@/lib/utils";

type Src = { n: number; title: string; href: string; kind: string };
type Msg = { role: "user" | "assistant"; content: string; sources?: Src[]; error?: boolean };
const KEY = "zm-assistant";
const OPEN_EVENT = "zm-open-assistant";
/** Opens the assistant from anywhere, optionally with a question. */
export const openAssistant = (q?: string) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: q }));

function suggestions(path: string): string[] {
  if (/^\/hadith\/(books\/[a-z]+\/\d|\d)/.test(path)) return ["এই হাদীসের মূল শিক্ষা কী?", "এই হাদীসটি সহজ ভাষায় বুঝিয়ে দিন", "এ বিষয়ে আর কোন হাদীস আছে?"];
  if (/^\/qa\//.test(path)) return ["এই উত্তরের সারকথা কী?", "এ বিষয়ে কুরআনে কী বলা হয়েছে?", "সম্পর্কিত আর কোন প্রশ্নোত্তর আছে?"];
  if (/^\/articles\//.test(path)) return ["এই প্রবন্ধের সারসংক্ষেপ দিন", "মূল পয়েন্টগুলো তালিকা করে দিন"];
  if (/^\/quran/.test(path)) return ["আয়াতুল কুরসীর অর্থ কী?", "ধৈর্য নিয়ে কুরআনে কী আছে?", "সূরা মুলক পড়ার ফযীলত"];
  if (/^\/(salat|prayer-times)/.test(path)) return ["ওযু ভঙ্গের কারণগুলো কী?", "সাহু সিজদা কখন দিতে হয়?", "নামাজের ফরয কয়টি?"];
  return ["যাকাত কার উপর ফরয?", "ঘুমানোর আগের দু'আ কী?", "জুমার দিনের সুন্নাতগুলো কী কী?", "সাইটে কী কী আছে?"];
}

/** Light markdown: paragraphs, bullets, **bold**, [links](/x) and [১] citations. */
function Rich({ text, sources }: { text: string; sources?: Src[] }) {
  const clean = text.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").replace(/—/g, "–").trim();
  const inline = (s: string, k: string) => {
    const parts = s.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|\[[০-৯0-9]{1,2}\])/g);
    return parts.map((p, i) => {
      const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (link) {
        const href = link[2]!;
        return href.startsWith("/") ? <Link key={k + i} href={href} className="font-semibold text-primary underline-offset-2 hover:underline">{link[1]}</Link>
          : <a key={k + i} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-primary hover:underline">{link[1]}</a>;
      }
      if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={k + i} className="font-bold text-[#0d3550]">{p.slice(2, -2)}</strong>;
      const cite = p.match(/^\[([০-৯0-9]{1,2})\]$/);
      if (cite) {
        const n = Number(cite[1]!.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
        const s = sources?.find((x) => x.n === n);
        return s ? <Link key={k + i} href={s.href} title={s.title} className="mx-0.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e7f3fa] px-1 align-[2px] text-[11px] font-bold text-primary hover:bg-primary hover:text-white">{toBnDigits(n)}</Link> : null;
      }
      return <span key={k + i}>{p}</span>;
    });
  };
  const blocks = clean.split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blocks.map((b, bi) => {
        const lines = b.split("\n").filter(Boolean);
        if (lines.length && lines.every((l) => /^\s*([-*•]|\d+[.)]|[০-৯]+[.)])\s+/.test(l))) {
          const ordered = /^\s*(\d|[০-৯])/.test(lines[0]!);
          const L = ordered ? "ol" : "ul";
          return <L key={bi} className={cn("space-y-1 pl-5", ordered ? "list-decimal" : "list-disc", "marker:text-primary")}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)]|[০-৯]+[.)])\s+/, ""), `${bi}-${li}-`)}</li>)}</L>;
        }
        return <p key={bi}>{lines.map((l, li) => <span key={li}>{li > 0 && <br />}{inline(l.replace(/^#+\s*/, ""), `${bi}-${li}-`)}</span>)}</p>;
      })}
    </div>
  );
}

function AnswerActions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  const plain = text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\[[০-৯0-9]{1,2}\]/g, "").replace(/[*#]/g, "");
  const btn = "grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[#eef1f3] hover:text-primary";
  return (
    <div className="mt-1.5 flex items-center gap-0.5">
      <button type="button" className={btn} aria-label="কপি করুন" title="কপি করুন" onClick={async () => { try { await navigator.clipboard.writeText(plain); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }}>{copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}</button>
      <button type="button" className={btn} aria-label={playing ? "থামান" : "শুনুন"} title={playing ? "থামান" : "শুনুন"} onClick={() => { if (playing) { stopAll(); setPlaying(false); return; } setPlaying(true); speak(plain, "bn", () => setPlaying(false), () => setPlaying(false)); }}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
    </div>
  );
}

function Sources({ list }: { list: Src[] }) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  return (
    <div className="mt-2">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 rounded-full bg-[#eef1f3] px-2.5 py-1 text-[12px] font-semibold text-[#4a5a65] hover:bg-[#e3e8ec]">
        <BookOpen className="size-3.5" />{toBnDigits(list.length)}টি সূত্র<ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ol className="mt-2 space-y-1">
          {list.map((s) => (
            <li key={s.n}>
              <Link href={s.href} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[13px] hover:bg-[#f1f4f6]">
                <span className="mt-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e7f3fa] px-1 text-[11px] font-bold text-primary">{toBnDigits(s.n)}</span>
                <span className="min-w-0"><span className="line-clamp-2 font-semibold text-[#0d3550]">{s.title}</span><span className="text-[11.5px] text-muted-foreground">{s.kind}</span></span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

type Rec = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** The site assistant: a floating button and a chat panel, on every page. */
export function Assistant() {
  const path = usePathname();
  const viewer = useViewer();
  const dialog = useDialog();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<Rec | null>(null);

  useEffect(() => {
    try { setMsgs(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch {}
    const W = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setMicOk(Boolean(W.SpeechRecognition || W.webkitSpeechRecognition));
    const on = (e: Event) => { setOpen(true); const q = (e as CustomEvent<string | undefined>).detail; if (q) setTimeout(() => void ask(q), 50); };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(msgs.filter((m) => !m.error).slice(-30))); } catch {} }, [msgs]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    const mobile = window.matchMedia("(max-width: 639px)").matches;
    if (mobile) document.body.style.overflow = "hidden";
    setTimeout(() => input.current?.focus(), 80);
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const ask = useCallback(async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText("");
    const history = [...msgs.filter((m) => !m.error), { role: "user" as const, content: question }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    const patch = (fn: (m: Msg) => Msg) => setMsgs((all) => { const n = [...all]; n[n.length - 1] = fn(n[n.length - 1]!); return n; });
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-12).map(({ role, content }) => ({ role, content })), path }), signal: ctrl.signal });
      if (!res.body) throw new Error();
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const l of lines) {
          if (!l.trim()) continue;
          const j = JSON.parse(l) as { sources?: Src[]; t?: string; error?: string };
          if (j.sources) patch((m) => ({ ...m, sources: j.sources }));
          if (j.t) patch((m) => ({ ...m, content: m.content + j.t }));
          if (j.error) patch((m) => ({ ...m, content: j.error!, error: true }));
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") patch((m) => ({ ...m, content: "সংযোগে সমস্যা হয়েছে। ইন্টারনেট দেখে আবার চেষ্টা করুন।", error: true }));
    }
    patch((m) => (m.content ? m : { ...m, content: "উত্তর পাওয়া যায়নি। প্রশ্নটি একটু অন্যভাবে লিখে দেখুন।", error: true }));
    setBusy(false);
    abort.current = null;
  }, [busy, msgs, path]);

  function listen() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return;
    if (listening) return rec.current?.stop();
    const r = new C();
    r.lang = "bn-BD"; r.interimResults = false;
    r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0].transcript).join(" "); setText((v) => (v ? v + " " : "") + t); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r; setListening(true); r.start();
  }
  async function reset() {
    if (msgs.length && !(await dialog.confirm({ title: "নতুন কথোপকথন শুরু করবেন?", message: "এখনকার সব প্রশ্ন ও উত্তর মুছে যাবে।", tone: "danger", confirmText: "মুছে নতুন শুরু", cancelText: "না" }))) return;
    abort.current?.abort(); stopAll(); setMsgs([]);
  }

  const name = viewer.status === "signed-in" ? viewer.name?.split(" ")[0] : null;
  if (/^\/(admin|login|signup|reset-password)/.test(path)) return null;

  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label="যাদুল সহকারী খুলুন"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+76px)] right-3 z-30 flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-[#0f6c9c] to-[#0d3550] pl-3.5 pr-3.5 text-white shadow-[0_4px_16px_rgba(13,53,80,0.35)] transition hover:brightness-110 print:hidden sm:pr-4 lg:bottom-6 lg:right-6">
          <Sparkles className="size-5 text-[#f3cf8c]" aria-hidden /><span className="hidden text-[14.5px] font-semibold sm:inline">সহকারী</span>
        </button>
      )}
      {open && (
        <div role="dialog" aria-modal="false" aria-label="যাদুল সহকারী" className="fixed inset-0 z-[65] flex flex-col bg-[#f4f6f8] sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100vh-110px))] sm:w-[400px] sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-[0_12px_40px_rgba(13,53,80,0.22)]">
          <header className="flex shrink-0 items-center gap-3 bg-gradient-to-br from-[#0f6c9c] to-[#0d3550] px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] text-white sm:pt-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15"><Sparkles className="size-5 text-[#f3cf8c]" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-bold leading-tight">যাদুল সহকারী</p>
              <p className="truncate text-[12px] text-white/75">সাইটের কুরআন, হাদীস ও প্রশ্নোত্তর থেকে উত্তর</p>
            </div>
            <button type="button" onClick={reset} aria-label="নতুন কথোপকথন" title="নতুন কথোপকথন" className="grid size-9 place-items-center rounded-full hover:bg-white/15"><RotateCcw className="size-[18px]" /></button>
            <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" title="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-white/15"><X className="size-5" /></button>
          </header>

          <div ref={list} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 text-[15px] leading-relaxed">
            {msgs.length === 0 && (
              <div className="px-1 pt-2">
                <p className="text-[17px] font-bold text-[#0d3550]">আসসালামু আলাইকুম{name ? `, ${name}` : ""}!</p>
                <p className="mt-1 text-[14px] text-muted-foreground">কুরআন, হাদীস, মাসআলা, দু'আ বা সাইটের যেকোনো বিষয়ে জিজ্ঞেস করুন। উত্তরের সাথে সাইটের সূত্র দেখাব।</p>
                <div className="mt-4 flex flex-col gap-2">
                  {suggestions(path).map((s) => (
                    <button key={s} type="button" onClick={() => void ask(s)} className="rounded-xl border border-[#d6e0e7] bg-white px-3.5 py-2.5 text-left text-[14px] text-[#0d3550] hover:border-primary">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => m.role === "user" ? (
              <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-white">{m.content}</p></div>
            ) : (
              <div key={i} className="flex gap-2">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#0d3550]"><Sparkles className="size-3.5 text-[#f3cf8c]" /></span>
                <div className="min-w-0 flex-1">
                  <div className={cn("rounded-2xl rounded-tl-md border bg-white px-3.5 py-2.5 text-foreground", m.error && "border-[#f1c9c4] bg-[#fdf6f5] text-[#a1352b]")}>
                    {m.content ? <Rich text={m.content} sources={m.sources} /> : (
                      <span className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
                        <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${d * 150}ms` }} />)}</span>
                        {m.sources ? "উত্তর লিখছি…" : "সাইটে খুঁজছি…"}
                      </span>
                    )}
                  </div>
                  {!m.error && m.content && !(busy && i === msgs.length - 1) && <AnswerActions text={m.content} />}
                  {m.sources && !(busy && i === msgs.length - 1) && <Sources list={m.sources} />}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="shrink-0 border-t bg-white px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5">
            <div className="flex items-end gap-1.5 rounded-2xl border border-[#cfd8de] bg-white px-2 py-1.5 focus-within:border-primary">
              <textarea ref={input} rows={1} value={text} onChange={(e) => setText(e.target.value)} maxLength={1500}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !window.matchMedia("(max-width: 639px)").matches) { e.preventDefault(); void ask(text); } }}
                placeholder={listening ? "শুনছি…" : "প্রশ্ন লিখুন…"} aria-label="প্রশ্ন লিখুন" className="max-h-36 min-h-9 flex-1 resize-none overflow-y-auto bg-transparent px-1.5 py-1.5 text-[15px] leading-snug focus:outline-none" />
              {micOk && <button type="button" onClick={listen} aria-label={listening ? "শোনা থামান" : "বলে জিজ্ঞেস করুন"} title="বলে জিজ্ঞেস করুন" className={cn("grid size-9 shrink-0 place-items-center rounded-full", listening ? "bg-[#c0392b] text-white" : "text-muted-foreground hover:bg-[#eef1f3]")}><Mic className="size-[18px]" /></button>}
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()} aria-label="থামান" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0d3550] text-white"><Square className="size-3.5 fill-current" /></button>
              ) : (
                <button type="submit" disabled={!text.trim()} aria-label="পাঠান" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-white disabled:bg-[#cfd8de]"><ArrowUp className="size-[18px]" /></button>
              )}
            </div>
            <p className="mt-1.5 text-center text-[11.5px] text-muted-foreground">সহকারী ভুল করতে পারে। গুরুত্বপূর্ণ মাসআলায় <Link href="/ask" className="font-semibold text-primary hover:underline">আলেমের কাছে প্রশ্ন করুন</Link>।</p>
          </form>
        </div>
      )}
    </>
  );
}
