"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Mic, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Rec = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const LANGS = [
  { v: "bn", label: "বাংলা", speech: "bn-BD", hint: "বাংলা অর্থে খুঁজুন বা ২:২৫৫ লিখুন" },
  { v: "ar", label: "আরবি", speech: "ar-SA", hint: "আরবি শব্দ বা আয়াতের অংশ লিখুন" },
  { v: "en", label: "English", speech: "en-US", hint: "Surah name or Baqarah 255" },
] as const;

/** Quran search: Bengali meaning, Arabic text, or a reference like "২:২৫৫" / "Baqarah 255"; with voice input. */
export function QuranSearch({ defaultValue = "", defaultLang = "bn", className }: { defaultValue?: string; defaultLang?: string; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const [lang, setLang] = useState<(typeof LANGS)[number]["v"]>((LANGS.find((l) => l.v === defaultLang)?.v ?? "bn"));
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const rec = useRef<Rec | null>(null);
  const cur = LANGS.find((l) => l.v === lang)!;

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setSupported(Boolean(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);

  const go = (v: string) => v.trim() && router.push(`/quran/search?${new URLSearchParams({ q: v.trim(), lang }).toString()}`);

  function listen() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return;
    if (listening) return rec.current?.stop();
    const r = new C();
    r.lang = cur.speech; r.interimResults = false;
    r.onresult = (e) => { const t = e.results[0]?.[0]?.transcript ?? ""; setQ(t); go(t); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r; setListening(true); r.start();
  }

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); go(q); }} className={cn("flex h-14 items-center gap-1 rounded-full border border-[#dbe5ec] bg-white p-1.5 pl-4 shadow-[0_10px_30px_-18px_rgba(11,95,138,.5)]", className)}>
      <Search className="size-5 shrink-0 text-primary" aria-hidden />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={cur.hint} aria-label="কুরআনে খুঁজুন" dir={lang === "ar" ? "rtl" : "ltr"}
        className={cn("h-full min-w-0 flex-1 bg-transparent px-2 text-[15px] text-foreground outline-none", lang === "ar" && "font-arabic text-lg")} />
      {supported && (
        <button type="button" onClick={listen} aria-label={listening ? "শোনা বন্ধ করুন" : "বলে খুঁজুন"} title="বলে খুঁজুন"
          className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-colors", listening ? "bg-[#d93b30] text-white" : "bg-[#e7f3fa] text-primary hover:bg-[#d8ecf7]")}>
          {listening ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
        </button>
      )}
      <label className="relative shrink-0">
        <span className="sr-only">খোঁজার ভাষা</span>
        <select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} className="h-11 appearance-none rounded-full bg-[#f1f4f7] pl-3 pr-7 text-sm font-semibold text-[#0d3550] outline-none">
          {LANGS.map((l) => <option key={l.v} value={l.v}>{l.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </label>
    </form>
  );
}
