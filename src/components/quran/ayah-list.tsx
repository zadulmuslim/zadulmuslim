"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, BookOpenText, Check, Copy, Eye, EyeOff, Languages, Link2, Loader2, Mic, NotebookText, Pause, Play, ScrollText, Settings2, X } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

interface A { ayah: number; juz: number | null; text_ar: string; text_bn: string | null; has_notes: boolean }
type Mode = "translation" | "tilawat" | "test";

const PREFS = "zm-quran-prefs";
const MODE_KEY = "zm-quran-mode";
const LAST_KEY = "zm-quran-last";
const MARKS = "zm-quran-bookmarks";
const arNum = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });
const pad = (n: number) => String(n).padStart(3, "0");

export const RECITERS = [
  { id: "Alafasy_128kbps", name: "মিশারী রাশিদ আল-আফাসী" },
  { id: "Abdul_Basit_Murattal_192kbps", name: "আব্দুল বাসিত (মুরাত্তাল)" },
  { id: "Abdurrahmaan_As-Sudais_192kbps", name: "আব্দুর রহমান আস-সুদাইস" },
  { id: "Husary_128kbps", name: "মাহমুদ খলীল আল-হুসারী" },
  { id: "MaherAlMuaiqly128kbps", name: "মাহের আল-মুআইকলী" },
  { id: "Minshawy_Murattal_128kbps", name: "মুহাম্মাদ সিদ্দীক আল-মিনশাভী" },
] as const;
const TRANSLATIONS = [
  { id: 0, name: "ড. আবু বকর মুহাম্মাদ যাকারিয়া" },
  { id: 161, name: "তাইসীরুল কুরআন" },
  { id: 162, name: "রাওয়াইউল বায়ান" },
  { id: 163, name: "শেখ মুজিবুর রহমান" },
  { id: 20, name: "English – Saheeh International" },
] as const;
const TAFSIRS = [
  { id: 165, name: "আহসানুল বায়ান" },
  { id: 166, name: "আবু বকর যাকারিয়া" },
  { id: 164, name: "ইবনে কাসীর" },
  { id: 381, name: "ফাতহুল মাজীদ" },
] as const;

interface Prefs { showBn: boolean; size: number; reciter: string; translation: number; tafsir: number }
const DEFAULT_PREFS: Prefs = { showBn: true, size: 28, reciter: RECITERS[0].id, translation: 0, tafsir: 165 };

/** Arabic without vowel marks and with unified letter forms (for checking recitation). */
function normAr(s: string) {
  return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, "\u0627").replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647").replace(/\u0624/g, "\u0648").replace(/\u0626/g, "\u064A").replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();
}
/** Which words of the ayah were said, in order (longest common subsequence). */
function matchWords(ayah: string, said: string) {
  const a = normAr(ayah).split(" "), b = normAr(said).split(" ");
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const hit = new Array<boolean>(a.length).fill(false);
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++; else j++;
  }
  return { words: ayah.split(/\s+/), hit, score: a.length ? Math.round((hit.filter(Boolean).length / a.length) * 100) : 0 };
}

/** Footnotes and tafsir arrive as limited HTML; anything else is escaped. */
function NotesBody({ text }: { text: string }) {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = escape(text).replace(/&lt;b&gt;/g, "<strong>").replace(/&lt;\/b&gt;/g, "</strong>").split(/\n\s*\n/).map((p) => `<p>${p.trim().replace(/\n/g, "<br>")}</p>`).join("");
  return <div className="space-y-2 text-[15px] leading-relaxed [&_strong]:text-primary" dangerouslySetInnerHTML={{ __html: html }} />;
}
function TafsirBody({ html }: { html: string }) {
  return <div className="space-y-2 text-[15px] leading-[1.85] [&_h4]:mt-3 [&_h4]:font-bold [&_h4]:text-primary [&_strong]:text-primary" dangerouslySetInnerHTML={{ __html: html }} />;
}

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

function AyahItem({ surah, a, mode, prefs, alt, playing, onPlay, marked, onMark, juzStart }: {
  surah: number; a: A; mode: Mode; prefs: Prefs; alt: string | null; playing: boolean; onPlay: () => void; marked: boolean; onMark: () => void; juzStart: boolean;
}) {
  const [panel, setPanel] = useState<"notes" | "tafsir" | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [tafsir, setTafsir] = useState<{ id: number; html: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<"text" | "link" | null>(null);
  const [shown, setShown] = useState(false);
  const [check, setCheck] = useState<{ state: "idle" | "listening" | "done" | "error"; said?: string; msg?: string }>({ state: "idle" });
  const rec = useRef<Rec | null>(null);

  async function openNotes() {
    if (panel === "notes") return setPanel(null);
    setPanel("notes");
    if (notes !== null) return;
    setLoading(true);
    try { setNotes((await (await fetch(`/api/quran/notes?s=${surah}&a=${a.ayah}`)).json()).notes ?? ""); } catch { setNotes(""); }
    setLoading(false);
  }
  async function openTafsir() {
    if (panel === "tafsir") return setPanel(null);
    setPanel("tafsir");
    if (tafsir?.id === prefs.tafsir) return;
    setLoading(true);
    try { setTafsir({ id: prefs.tafsir, html: (await (await fetch(`/api/quran/tafsir?id=${prefs.tafsir}&s=${surah}&a=${a.ayah}`)).json()).html ?? null }); } catch { setTafsir({ id: prefs.tafsir, html: null }); }
    setLoading(false);
  }
  async function copy(kind: "text" | "link") {
    const url = `${window.location.origin}/quran/${surah}#a-${a.ayah}`;
    const bn = alt ?? a.text_bn ?? "";
    const text = kind === "link" ? url : `${a.text_ar}\n\n${bn}\n\n– সূরা ${toBnDigits(surah)}, আয়াত ${toBnDigits(a.ayah)}\n${url}`;
    try {
      if (kind === "link" && navigator.share) await navigator.share({ url, title: `কুরআন ${surah}:${a.ayah}` });
      else await navigator.clipboard.writeText(text);
      setCopied(kind); setTimeout(() => setCopied(null), 1500);
    } catch {}
  }
  function recite() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return setCheck({ state: "error", msg: "এই ব্রাউজারে কণ্ঠ শনাক্তকরণ নেই। Chrome-এ চেষ্টা করুন।" });
    if (check.state === "listening") return rec.current?.stop();
    const r = new C();
    r.lang = "ar-SA"; r.interimResults = false; r.continuous = true;
    let said = "";
    r.onresult = (e) => { said = Array.from(e.results).map((x) => x[0].transcript).join(" "); };
    r.onend = () => setCheck(said ? { state: "done", said } : { state: "error", msg: "কিছু শোনা যায়নি। আবার তেলাওয়াত করুন।" });
    r.onerror = (e) => setCheck({ state: "error", msg: e.error === "not-allowed" ? "মাইক্রোফোনের অনুমতি দিন।" : "শোনা যায়নি। আবার চেষ্টা করুন।" });
    rec.current = r; setCheck({ state: "listening" }); r.start();
  }
  const result = check.state === "done" && check.said ? matchWords(a.text_ar, check.said) : null;
  const bn = alt ?? a.text_bn;
  const btn = "grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-primary";

  if (mode === "tilawat") {
    return (
      <span id={`a-${a.ayah}`} className={cn("scroll-mt-28 rounded-md transition-colors", playing && "bg-[#fbe7b5]")}>
        <span onClick={onPlay} className="cursor-pointer">{a.text_ar}</span>{" "}
        <span className="inline-block text-[0.8em] text-accent">﴿{arNum(a.ayah)}﴾</span>{" "}
      </span>
    );
  }

  return (
    <li id={`a-${a.ayah}`} className="scroll-mt-28">
      {juzStart && a.juz && (
        <p className="my-4 flex items-center gap-3 text-xs font-semibold">
          <span className="h-px flex-1 bg-accent/50" /><span className="rounded-full bg-accent/15 px-3 py-1 text-primary">পারা {toBnDigits(a.juz)} শুরু</span><span className="h-px flex-1 bg-accent/50" />
        </p>
      )}
      <div className={cn("surface p-4 transition-shadow target:ring-2 target:ring-accent sm:p-5", playing && "ring-2 ring-[#e6b740]")}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <a href={`#a-${a.ayah}`} className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-xs font-bold text-primary">{toBnDigits(surah)}:{toBnDigits(a.ayah)}</a>
          <div className="flex items-center gap-0.5">
            <button type="button" onClick={onPlay} className={btn} aria-label={playing ? "থামান" : "তেলাওয়াত শুনুন"} title={playing ? "থামান" : "তেলাওয়াত শুনুন"}>{playing ? <Pause className="size-4 text-primary" /> : <Play className="size-4" />}</button>
            <button type="button" onClick={onMark} className={btn} aria-label={marked ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} title={marked ? "বুকমার্ক সরান" : "বুকমার্ক করুন"}>{marked ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />}</button>
            <button type="button" onClick={() => copy("text")} className={btn} aria-label="আয়াত কপি করুন" title="আয়াত কপি করুন">{copied === "text" ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}</button>
            <button type="button" onClick={() => copy("link")} className={btn} aria-label="লিংক শেয়ার করুন" title="লিংক শেয়ার করুন">{copied === "link" ? <Check className="size-4 text-primary" /> : <Link2 className="size-4" />}</button>
          </div>
        </div>

        {mode === "test" ? (
          <div>
            <p lang="ar" dir="rtl" className={cn("font-quran leading-[2.3] text-foreground transition", !shown && !result && "select-none blur-[7px]")} style={{ fontSize: `${prefs.size}px` }}>
              {result ? result.words.map((w, i) => <span key={i} className={result.hit[i] ? "text-[#1f6b45]" : "rounded bg-[#fdf0ef] text-[#a1352b]"}>{w} </span>) : a.text_ar}{" "}
              <span className="inline-block text-[0.8em] text-accent">﴿{arNum(a.ayah)}﴾</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={recite} className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold", check.state === "listening" ? "bg-[#d93b30] text-white" : "bg-primary text-white hover:bg-primary/90")}>
                {check.state === "listening" ? <><Loader2 className="size-4 animate-spin" />শেষ হলে চাপুন</> : <><Mic className="size-4" />তেলাওয়াত করে যাচাই</>}
              </button>
              <button type="button" onClick={() => setShown((s) => !s)} className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold hover:border-primary">
                {shown ? <><EyeOff className="size-4" />লুকান</> : <><Eye className="size-4" />আয়াত দেখুন</>}
              </button>
              {result && <span className={cn("rounded-full px-3 py-1 text-sm font-bold", result.score >= 90 ? "bg-[#e6f4ec] text-[#1f6b45]" : result.score >= 60 ? "bg-[#fbf3e2] text-[#7a520f]" : "bg-[#fdf0ef] text-[#a1352b]")}>{toBnDigits(result.score)}% মিলেছে</span>}
              {check.state === "error" && <span className="text-sm text-[#a1352b]">{check.msg}</span>}
            </div>
          </div>
        ) : (
          <>
            <p lang="ar" dir="rtl" className="font-quran leading-[2.3] text-foreground" style={{ fontSize: `${prefs.size}px` }}>
              {a.text_ar} <span className="inline-block text-[0.8em] text-accent">﴿{arNum(a.ayah)}﴾</span>
            </p>
            {prefs.showBn && bn && <p className="mt-3 border-t border-dashed pt-3 text-[16px] leading-[1.85] text-foreground/90">{bn}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={openTafsir} aria-expanded={panel === "tafsir"} className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/5">
                <ScrollText className="size-3.5" />{panel === "tafsir" ? "তাফসীর বন্ধ" : "তাফসীর"}
              </button>
              {a.has_notes && prefs.translation === 0 && (
                <button type="button" onClick={openNotes} aria-expanded={panel === "notes"} className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/5">
                  <NotebookText className="size-3.5" />{panel === "notes" ? "টীকা বন্ধ" : "টীকা"}
                </button>
              )}
            </div>
            {panel && (
              <div className="mt-3 rounded-xl bg-[#f4f8fb] p-4">
                {loading ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />লোড হচ্ছে…</p>
                  : panel === "notes" ? (notes ? <NotesBody text={notes} /> : <p className="text-sm text-muted-foreground">টীকা লোড করা যায়নি।</p>)
                  : tafsir?.html ? <><p className="mb-2 text-xs font-semibold text-muted-foreground">তাফসীর {TAFSIRS.find((t) => t.id === tafsir.id)?.name}</p><TafsirBody html={tafsir.html} /></>
                  : <p className="text-sm text-muted-foreground">এই আয়াতের তাফসীর পাওয়া যায়নি। পাশের আয়াতে একসাথে ব্যাখ্যা থাকতে পারে।</p>}
              </div>
            )}
          </>
        )}
      </div>
    </li>
  );
}

/** The surah reader: translation, tilawat (mushaf view) and memorisation check, with audio, tafsir and bookmarks. */
export function AyahList({ surah, ayahs }: { surah: number; ayahs: A[] }) {
  const [mode, setMode] = useState<Mode>("translation");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [panel, setPanel] = useState(false);
  const [alt, setAlt] = useState<string[] | null>(null);
  const [altLoading, setAltLoading] = useState(false);
  const [current, setCurrent] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [marks, setMarks] = useState<string[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
      setPrefs((d) => ({ ...d, ...p }));
      const fromUrl = new URLSearchParams(location.search).get("mode") as Mode | null;
      const m = fromUrl ?? (localStorage.getItem(MODE_KEY) as Mode | null);
      if (m && ["translation", "tilawat", "test"].includes(m)) setMode(m);
      setMarks(JSON.parse(localStorage.getItem(MARKS) ?? "[]"));
    } catch {}
  }, []);
  const save = (p: Partial<Prefs>) => setPrefs((d) => { const n = { ...d, ...p }; try { localStorage.setItem(PREFS, JSON.stringify(n)); } catch {} return n; });
  function pickMode(m: Mode) {
    setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch {}
    const url = new URL(location.href); if (m === "translation") url.searchParams.delete("mode"); else url.searchParams.set("mode", m);
    history.replaceState(null, "", url);
  }

  // Another translation from quran.com (ours is id 0).
  useEffect(() => {
    if (!prefs.translation) return setAlt(null);
    let off = false;
    setAltLoading(true);
    fetch(`/api/quran/translation?id=${prefs.translation}&s=${surah}`).then((r) => r.json()).then((d) => { if (!off) setAlt(d.verses ?? null); }).catch(() => !off && setAlt(null)).finally(() => !off && setAltLoading(false));
    return () => { off = true; };
  }, [prefs.translation, surah]);

  // Remember where the reader is.
  useEffect(() => {
    const els = ayahs.map((x) => document.getElementById(`a-${x.ayah}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top)[0];
      if (top) try { localStorage.setItem(LAST_KEY, JSON.stringify({ s: surah, a: Number(top.target.id.slice(2)) })); } catch {}
    }, { rootMargin: "-20% 0px -60% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ayahs, surah, mode]);

  const play = useCallback((n: number, all: boolean) => {
    const el = audio.current ?? (audio.current = new Audio());
    el.src = `https://everyayah.com/data/${prefs.reciter}/${pad(surah)}${pad(n)}.mp3`;
    el.onended = () => {
      if (all) {
        const i = ayahs.findIndex((x) => x.ayah === n);
        const next = ayahs[i + 1];
        if (next) return play(next.ayah, true);
      }
      setCurrent(null); setPlayingAll(false);
    };
    el.play().catch(() => { setCurrent(null); setPlayingAll(false); });
    setCurrent(n); setPlayingAll(all);
    document.getElementById(`a-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [prefs.reciter, surah, ayahs]);
  const stop = () => { audio.current?.pause(); setCurrent(null); setPlayingAll(false); };
  useEffect(() => () => audio.current?.pause(), []);

  function toggleMark(n: number) {
    const key = `${surah}:${n}`;
    setMarks((m) => { const next = m.includes(key) ? m.filter((x) => x !== key) : [...m, key]; try { localStorage.setItem(MARKS, JSON.stringify(next)); } catch {} return next; });
  }
  const altByAyah = useMemo(() => alt, [alt]);
  const MODES: { v: Mode; label: string; icon: typeof Languages }[] = [{ v: "translation", label: "অনুবাদ", icon: Languages }, { v: "tilawat", label: "তেলাওয়াত", icon: BookOpenText }, { v: "test", label: "যাচাই", icon: Mic }];

  return (
    <div>
      <div className="sticky top-[calc(var(--nav-h)+8px)] z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-white/95 p-2 shadow-[0_1px_2px_rgba(0,0,0,0.1)] backdrop-blur">
        <div role="radiogroup" aria-label="পড়ার ধরন" className="flex flex-1 gap-1">
          {MODES.map((m) => (
            <button key={m.v} type="button" role="radio" aria-checked={mode === m.v} onClick={() => pickMode(m.v)}
              className={cn("flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold", mode === m.v ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>
              <m.icon className="size-4" aria-hidden /><span>{m.label}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => (playingAll ? stop() : play(current ?? ayahs[0]!.ayah, true))} className="flex h-10 items-center gap-1.5 rounded-xl bg-[#e7f3fa] px-3 text-sm font-semibold text-primary hover:bg-[#d8ecf7]" aria-label={playingAll ? "তেলাওয়াত থামান" : "পুরো সূরা শুনুন"}>
          {playingAll ? <Pause className="size-4" /> : <Play className="size-4" />}<span className="hidden sm:inline">{playingAll ? "থামান" : "শুনুন"}</span>
        </button>
        <button type="button" onClick={() => setPanel(true)} className="grid size-10 place-items-center rounded-xl border hover:border-primary" aria-label="পড়ার সেটিং" title="পড়ার সেটিং"><Settings2 className="size-5 text-primary" /></button>
      </div>

      {panel && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/50 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && setPanel(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="rs-title" className="w-full max-w-md space-y-5 rounded-t-3xl bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
            <div className="flex items-center justify-between"><h2 id="rs-title" className="text-lg font-bold text-[#0d3550]">পড়ার সেটিং</h2><button type="button" onClick={() => setPanel(false)} className="grid size-9 place-items-center rounded-full hover:bg-muted" aria-label="বন্ধ করুন"><X className="size-5" /></button></div>
            <label className="block text-sm font-semibold">অনুবাদ
              <select value={prefs.translation} onChange={(e) => save({ translation: Number(e.target.value) })} className="mt-1.5 h-11 w-full rounded-xl border bg-white px-3 font-normal">{TRANSLATIONS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </label>
            <label className="block text-sm font-semibold">তাফসীর
              <select value={prefs.tafsir} onChange={(e) => save({ tafsir: Number(e.target.value) })} className="mt-1.5 h-11 w-full rounded-xl border bg-white px-3 font-normal">{TAFSIRS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </label>
            <label className="block text-sm font-semibold">ক্বারী
              <select value={prefs.reciter} onChange={(e) => { save({ reciter: e.target.value }); stop(); }} className="mt-1.5 h-11 w-full rounded-xl border bg-white px-3 font-normal">{RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
            </label>
            <label className="flex items-center justify-between gap-3 text-sm font-semibold">অনুবাদ দেখান
              <input type="checkbox" checked={prefs.showBn} onChange={(e) => save({ showBn: e.target.checked })} className="size-5 accent-[var(--primary)]" />
            </label>
            <label className="block text-sm font-semibold">আরবি লেখার আকার: {toBnDigits(prefs.size)}
              <input type="range" min={20} max={44} step={2} value={prefs.size} onChange={(e) => save({ size: +e.target.value })} className="mt-2 w-full accent-[var(--primary)]" />
            </label>
          </div>
        </div>
      )}
      {altLoading && <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />অনুবাদ লোড হচ্ছে…</p>}
      {mode === "test" && <p className="mb-3 rounded-xl bg-[#fbf3e2] px-4 py-3 text-sm text-[#7a520f]">আয়াত ঢাকা থাকবে। মুখস্থ থেকে তেলাওয়াত করুন, তারপর কোন শব্দ মিলেছে (সবুজ) আর কোনটা বাদ পড়েছে (লাল) দেখুন। Chrome-এ সবচেয়ে ভালো কাজ করে।</p>}

      {mode === "tilawat" ? (
        <div lang="ar" dir="rtl" className="surface px-5 py-6 text-justify font-quran leading-[2.4] sm:px-8" style={{ fontSize: `${prefs.size}px` }}>
          {ayahs.map((a) => <AyahItem key={a.ayah} surah={surah} a={a} mode={mode} prefs={prefs} alt={null} playing={current === a.ayah} onPlay={() => (current === a.ayah ? stop() : play(a.ayah, playingAll))} marked={false} onMark={() => {}} juzStart={false} />)}
        </div>
      ) : (
        <ol className="space-y-4">
          {ayahs.map((a, i) => (
            <AyahItem key={a.ayah} surah={surah} a={a} mode={mode} prefs={prefs} alt={altByAyah?.[a.ayah - 1] ?? null} playing={current === a.ayah}
              onPlay={() => (current === a.ayah ? stop() : play(a.ayah, false))} marked={marks.includes(`${surah}:${a.ayah}`)} onMark={() => toggleMark(a.ayah)}
              juzStart={i > 0 && a.juz !== ayahs[i - 1]?.juz} />
          ))}
        </ol>
      )}
    </div>
  );
}
