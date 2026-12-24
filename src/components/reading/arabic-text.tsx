"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, X } from "lucide-react";
import { AR_EVENT, listenArabic, matchWords, type ArEvent } from "@/components/reading/arabic-tools";
import { cn, toBnDigits } from "@/lib/utils";

/**
 * An Arabic passage that the action bar can drive: highlighted while it is read
 * aloud, and hidden for a memorisation check, with the words that matched marked.
 */
export function ArabicText({ pid, ar, className, quran = false }: { pid: string; ar: string; className?: string; quran?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [test, setTest] = useState<null | { state: "ready" | "listening" | "done"; said?: string }>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<ArEvent>).detail;
      if (d.pid !== pid) return;
      if (d.type === "playing") setPlaying(d.on);
      if (d.type === "msg") { setMsg(d.text); setTimeout(() => setMsg(null), 6000); }
      if (d.type === "test") setTest((t) => (t ? null : { state: "ready" }));
    };
    window.addEventListener(AR_EVENT, on);
    return () => window.removeEventListener(AR_EVENT, on);
  }, [pid]);

  const result = test?.state === "done" && test.said ? matchWords(ar, test.said) : null;
  function start() {
    if (test?.state === "listening") return stop.current?.();
    stop.current = listenArabic(
      (s) => setTest((t) => (s === "listening" ? { state: "listening" } : t?.state === "listening" ? { state: "ready" } : t)),
      (said) => setTest({ state: "done", said }),
      (m) => { setMsg(m); setTest({ state: "ready" }); },
    );
  }

  return (
    <div className="zm-ar">
      <p lang="ar" dir="rtl" className={cn(quran ? "font-quran" : "font-arabic", "rounded-lg transition-[filter,background-color]", playing && "bg-[#fbf3e2]", test && !result && "select-none blur-[7px]", className)}>
        {result ? result.words.map((w, i) => <span key={i} className={result.hit[i] ? "text-[#1f6b45]" : "rounded bg-[#fdf0ef] text-[#a1352b]"}>{w} </span>) : ar}
      </p>
      {test && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-primary/40 bg-[#f4f8fa] p-3" aria-live="polite">
          <button type="button" onClick={start} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-white", test.state === "listening" ? "bg-[#c0392b]" : "bg-primary")}>
            {test.state === "listening" ? <><Square className="size-4" aria-hidden />থামুন</> : <><Mic className="size-4" aria-hidden />{result ? "আবার পড়ুন" : "মুখস্থ পড়ুন"}</>}
          </button>
          {result && <span className={cn("rounded-full px-3 py-1 text-sm font-bold", result.score >= 90 ? "bg-[#e6f4ec] text-[#1f6b45]" : result.score >= 60 ? "bg-[#fbf3e2] text-[#7a520f]" : "bg-[#fdf0ef] text-[#a1352b]")}>{toBnDigits(result.score)}% মিলেছে</span>}
          <span className="text-[13px] text-muted-foreground">{test.state === "listening" ? "শুনছি… শেষ হলে থামুন চাপুন" : result ? "সবুজ শব্দ মিলেছে, লাল শব্দ বাদ পড়েছে বা ভুল হয়েছে।" : "লেখা লুকানো আছে। মাইকে চাপ দিয়ে মুখস্থ পড়ুন।"}</span>
          <button type="button" onClick={() => setTest(null)} aria-label="যাচাই বন্ধ করুন" className="ml-auto grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
        </div>
      )}
      {msg && <p role="status" className="mt-2 rounded-lg bg-[#fdf8ec] px-3 py-2 text-[13px] text-[#7a520f]">{msg}</p>}
    </div>
  );
}
