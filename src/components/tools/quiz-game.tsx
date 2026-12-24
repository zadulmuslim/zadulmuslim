"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, RotateCcw, Trophy, X } from "lucide-react";
import { QUIZ, QUIZ_CATS, type QuizQ } from "@/data/quiz";
import { cn, toBnDigits } from "@/lib/utils";

const PER_ROUND = 10;
const BEST = "zm-quiz-best";
type Played = { q: QuizQ; options: string[]; picked: string | null };

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; }
  return r;
}

export function QuizGame() {
  const [cat, setCat] = useState<string | null>(null);
  const [round, setRound] = useState<Played[]>([]);
  const [i, setI] = useState(0);
  const [best, setBest] = useState<Record<string, number>>({});
  useEffect(() => { try { setBest(JSON.parse(localStorage.getItem(BEST) ?? "{}")); } catch {} }, []);

  function start(c: string) {
    const pool = c === "mixed" ? QUIZ : QUIZ.filter((q) => q.cat === c);
    setRound(shuffle(pool).slice(0, PER_ROUND).map((q) => ({ q, options: shuffle(q.options), picked: null })));
    setI(0);
    setCat(c);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const cur = round[i];
  const done = cat && i >= round.length;
  const score = round.filter((r) => r.picked === r.q.answer).length;

  useEffect(() => {
    if (!done || !cat) return;
    setBest((b) => {
      if ((b[cat] ?? -1) >= score) return b;
      const next = { ...b, [cat]: score };
      try { localStorage.setItem(BEST, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [done, cat, score]);

  const catLabel = useMemo(() => (cat === "mixed" ? "মিশ্র" : QUIZ_CATS.find((c) => c.id === cat)?.label ?? ""), [cat]);

  if (!cat) {
    const cards = [{ id: "mixed", label: "মিশ্র কুইজ", icon: "🎯" }, ...QUIZ_CATS];
    return (
      <div>
        <p className="mb-3 text-center text-[15px] text-muted-foreground">একটি বিষয় বেছে নিন। প্রতি রাউন্ডে {toBnDigits(PER_ROUND)}টি প্রশ্ন, প্রতিটির উত্তরের সাথে ব্যাখ্যা।</p>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((c) => {
            const total = c.id === "mixed" ? QUIZ.length : QUIZ.filter((q) => q.cat === c.id).length;
            return (
              <li key={c.id}>
                <button type="button" onClick={() => start(c.id)} className="surface flex h-full w-full flex-col items-center gap-2 px-3 py-5 text-center transition-shadow hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                  <span className="text-[32px]" aria-hidden>{c.icon}</span>
                  <span className="text-[16px] font-bold text-[#0d3550]">{c.label}</span>
                  <span className="text-[13px] text-muted-foreground">{toBnDigits(total)}টি প্রশ্ন</span>
                  {best[c.id] !== undefined && <span className="rounded-full bg-[#fbf3e2] px-2.5 py-0.5 text-[12px] font-semibold text-[#7a520f]">সেরা: {toBnDigits(best[c.id]!)}/{toBnDigits(Math.min(PER_ROUND, total))}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (done) {
    const pct = Math.round((score / round.length) * 100);
    const msg = pct === 100 ? "মাশাআল্লাহ! সবগুলো সঠিক।" : pct >= 70 ? "চমৎকার! আরেকটু হলেই পূর্ণ নম্বর।" : pct >= 40 ? "ভালো চেষ্টা! ব্যাখ্যাগুলো পড়ে আবার চেষ্টা করুন।" : "নিয়মিত পড়ুন, আবার চেষ্টা করুন।";
    const wrong = round.filter((r) => r.picked !== r.q.answer);
    return (
      <div className="mx-auto max-w-2xl">
        <div className="surface px-5 py-7 text-center">
          <Trophy className="mx-auto size-12 text-[#e6b740]" aria-hidden />
          <p className="mt-2 text-sm font-semibold text-[#b07d22]">{catLabel}</p>
          <p className="mt-1 text-[40px] font-bold leading-none text-[#0d3550]">{toBnDigits(score)}<span className="text-[22px] text-muted-foreground">/{toBnDigits(round.length)}</span></p>
          <p className="mt-2 text-[16px] text-foreground/85">{msg}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => start(cat)} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-[15px] font-semibold text-white"><RotateCcw className="size-4" aria-hidden />আবার খেলুন</button>
            <button type="button" onClick={() => setCat(null)} className="h-11 rounded-xl border bg-white px-5 text-[15px] font-semibold text-[#0d3550] hover:border-primary">অন্য বিষয়</button>
          </div>
        </div>
        {wrong.length > 0 && (
          <section aria-labelledby="review" className="mt-5">
            <h2 id="review" className="mb-2 text-lg font-bold text-[#0d3550]">যেগুলো ভুল হয়েছে</h2>
            <ul className="space-y-2.5">
              {wrong.map((r) => (
                <li key={r.q.q} className="surface p-4">
                  <p className="font-semibold text-[#0d3550]">{r.q.q}</p>
                  <p className="mt-1.5 text-[15px]"><span className="text-[#a1352b]">আপনার উত্তর: {r.picked ?? "–"}</span></p>
                  <p className="text-[15px] font-semibold text-[#1f6b45]">সঠিক উত্তর: {r.q.answer}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{r.q.why}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const answered = cur!.picked !== null;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <button type="button" onClick={() => setCat(null)} className="font-semibold text-primary hover:underline">← বিষয় পরিবর্তন</button>
        <span className="text-muted-foreground">{catLabel} · প্রশ্ন {toBnDigits(i + 1)}/{toBnDigits(round.length)} · সঠিক {toBnDigits(score)}</span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-[#e3e9ed]"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((i + (answered ? 1 : 0)) / round.length) * 100}%` }} /></div>
      <div className="surface p-5 sm:p-6">
        <h2 className="text-[19px] font-bold leading-snug text-[#0d3550]">{cur!.q.q}</h2>
        <ul className="mt-4 space-y-2">
          {cur!.options.map((o) => {
            const correct = o === cur!.q.answer, mine = o === cur!.picked;
            return (
              <li key={o}>
                <button type="button" disabled={answered} onClick={() => setRound((r) => r.map((x, k) => (k === i ? { ...x, picked: o } : x)))}
                  className={cn("flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-[16px] transition-colors",
                    !answered && "bg-white hover:border-primary hover:bg-[#f4f8fa]",
                    answered && correct && "border-[#2f9e6b] bg-[#e9f6ef] font-semibold text-[#1f6b45]",
                    answered && mine && !correct && "border-[#d9534f] bg-[#fdf1ef] text-[#a1352b]",
                    answered && !correct && !mine && "bg-white opacity-60")}>
                  <span>{o}</span>
                  {answered && correct && <Check className="size-5 shrink-0" aria-label="সঠিক" />}
                  {answered && mine && !correct && <X className="size-5 shrink-0" aria-label="ভুল" />}
                </button>
              </li>
            );
          })}
        </ul>
        {answered && (
          <div className="mt-4" aria-live="polite">
            <p className={cn("text-[15px] font-bold", cur!.picked === cur!.q.answer ? "text-[#1f6b45]" : "text-[#a1352b]")}>{cur!.picked === cur!.q.answer ? "সঠিক উত্তর!" : "ভুল হয়েছে।"}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-foreground/85">{cur!.q.why}</p>
            <button type="button" onClick={() => setI(i + 1)} className="mt-4 inline-flex h-11 items-center gap-1 rounded-xl bg-primary px-5 text-[15px] font-semibold text-white">
              {i + 1 < round.length ? "পরের প্রশ্ন" : "ফলাফল দেখুন"} <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
