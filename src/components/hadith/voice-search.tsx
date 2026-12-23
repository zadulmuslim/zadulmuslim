"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mic, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Rec = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** Search box with voice input (Bengali speech), submitting to `action` with the given hidden params. */
export function VoiceSearch({ action, placeholder, defaultValue = "", hidden = {}, className, onType }: { action: string; placeholder: string; defaultValue?: string; hidden?: Record<string, string>; className?: string; onType?: (v: string) => void }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const rec = useRef<Rec | null>(null);

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    setSupported(Boolean(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);

  function go(value: string) {
    const v = value.trim();
    if (!v) return;
    const p = new URLSearchParams({ ...hidden, q: v });
    router.push(`${action}?${p.toString()}`);
  }

  function listen() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return;
    if (listening) return rec.current?.stop();
    const r = new C();
    r.lang = "bn-BD"; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e) => { const t = e.results[0]?.[0]?.transcript ?? ""; setQ(t); onType?.(t); go(t); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r; setListening(true); r.start();
  }

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); go(q); }} className={cn("flex h-14 items-center gap-1 rounded-full border border-[#dbe5ec] bg-white p-1.5 pl-4 shadow-[0_10px_30px_-18px_rgba(11,95,138,.5)]", className)}>
      <Search className="size-5 shrink-0 text-primary" aria-hidden />
      <input value={q} onChange={(e) => { setQ(e.target.value); onType?.(e.target.value); }} placeholder={placeholder} aria-label={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-[15px] text-foreground outline-none" />
      {supported && (
        <button type="button" onClick={listen} aria-label={listening ? "শোনা বন্ধ করুন" : "বলে খুঁজুন"} title="বলে খুঁজুন"
          className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-colors", listening ? "bg-[#d93b30] text-white" : "bg-[#e7f3fa] text-primary hover:bg-[#d8ecf7]")}>
          {listening ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
        </button>
      )}
      <button type="submit" className="h-11 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90">খুঁজুন</button>
    </form>
  );
}
