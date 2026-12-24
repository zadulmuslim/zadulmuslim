"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpenText, Pause, Play, Repeat, Repeat1, Search, SkipBack, SkipForward } from "lucide-react";
import { MicButton } from "@/components/search/mic-button";
import { RECITERS } from "@/components/quran/ayah-list";
import { cn, toBnDigits } from "@/lib/utils";

type S = { number: number; name_bn: string; name_ar: string; ayah_count: number };
const pad = (n: number) => String(n).padStart(3, "0");
const PREFS = "zm-quran-prefs";

/** Whole-surah recitation player: any reciter, ayah by ayah, with repeat and continuous play. */
export function QuranPlayer({ surahs }: { surahs: S[] }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [reciter, setReciter] = useState<string>(RECITERS[0].id);
  const [surah, setSurah] = useState(1);
  const [ayah, setAyah] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [repeat, setRepeat] = useState<"off" | "surah" | "ayah">("off");
  const [rate, setRate] = useState(1);
  const [q, setQ] = useState("");
  const s = surahs.find((x) => x.number === surah)!;

  useEffect(() => {
    try { const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}"); if (p.reciter) setReciter(p.reciter); } catch {}
    audio.current = new Audio();
    return () => audio.current?.pause();
  }, []);
  function saveReciter(r: string) {
    setReciter(r);
    try { const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}"); localStorage.setItem(PREFS, JSON.stringify({ ...p, reciter: r })); } catch {}
  }

  // Load and play the current ayah whenever it (or the reciter) changes while playing.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (!playing) { a.pause(); return; }
    a.src = `https://everyayah.com/data/${reciter}/${pad(surah)}${pad(ayah)}.mp3`;
    a.playbackRate = rate;
    a.play().catch(() => setPlaying(false));
  }, [playing, surah, ayah, reciter]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.onended = () => {
      if (repeat === "ayah") { a.currentTime = 0; a.play().catch(() => {}); return; }
      if (ayah < s.ayah_count) return setAyah(ayah + 1);
      if (repeat === "surah") return setAyah(1);
      if (surah < 114) { setSurah(surah + 1); setAyah(1); } else setPlaying(false);
    };
  }, [ayah, surah, repeat, s.ayah_count]);

  const go = (n: number) => { setSurah(n); setAyah(1); setPlaying(true); };
  const list = useMemo(() => {
    const t = q.trim();
    return t ? surahs.filter((x) => String(x.number) === t || x.name_bn.includes(t) || x.name_ar.includes(t)) : surahs;
  }, [q, surahs]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0d3550] to-[#0b5f8a] p-5 text-white sm:p-6">
        <p className="text-[13px] text-white/70">এখন বাজছে</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[26px] font-bold">সূরা {s.name_bn}</h2>
            <p className="text-[14px] text-white/75">আয়াত {toBnDigits(ayah)} / {toBnDigits(s.ayah_count)}</p>
          </div>
          <p lang="ar" dir="rtl" className="font-quran text-[34px] leading-none text-[#f3cf8c]">{s.name_ar}</p>
        </div>
        <input type="range" min={1} max={s.ayah_count} value={ayah} onChange={(e) => setAyah(Number(e.target.value))} aria-label="আয়াত বাছুন" className="mt-4 w-full accent-[#e6b740]" />
        <div className="mt-3 flex items-center justify-center gap-3">
          <button type="button" onClick={() => (ayah > 1 ? setAyah(ayah - 1) : surah > 1 && go(surah - 1))} aria-label="আগের আয়াত" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><SkipBack className="size-5" /></button>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "থামান" : "চালান"} className="grid size-16 place-items-center rounded-full bg-[#e6b740] text-[#0d3550] hover:brightness-105">{playing ? <Pause className="size-7" /> : <Play className="ml-1 size-7" />}</button>
          <button type="button" onClick={() => (ayah < s.ayah_count ? setAyah(ayah + 1) : surah < 114 && go(surah + 1))} aria-label="পরের আয়াত" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><SkipForward className="size-5" /></button>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px]">
          <button type="button" onClick={() => setRepeat((r) => (r === "off" ? "surah" : r === "surah" ? "ayah" : "off"))} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-semibold", repeat === "off" ? "bg-white/10" : "bg-white text-[#0d3550]")}>
            {repeat === "ayah" ? <Repeat1 className="size-4" /> : <Repeat className="size-4" />}{repeat === "off" ? "পরের সূরায় যাবে" : repeat === "surah" ? "সূরা বারবার" : "আয়াত বারবার"}
          </button>
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="গতি" className="h-9 rounded-full bg-white/10 px-3 font-semibold text-white [&>option]:text-[#0d3550]">
            {[0.75, 1, 1.25, 1.5].map((r) => <option key={r} value={r}>গতি {toBnDigits(r)}x</option>)}
          </select>
          <Link href={`/quran/${surah}#a-${ayah}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 font-semibold hover:bg-white/20"><BookOpenText className="size-4" />অর্থসহ পড়ুন</Link>
        </div>
        <label className="mt-4 block text-[13px] text-white/75">
          কারী
          <select value={reciter} onChange={(e) => saveReciter(e.target.value)} className="mt-1 h-11 w-full rounded-xl bg-white/10 px-3 text-[15px] font-semibold text-white [&>option]:text-[#0d3550]">
            {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      </div>

      <div className="surface flex max-h-[520px] flex-col overflow-hidden">
        <label className="m-3 flex h-11 items-center gap-2 rounded-full border bg-white px-3.5 focus-within:border-primary">
          <Search className="size-4 text-primary" aria-hidden />
          <span className="sr-only">সূরা খুঁজুন</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সূরার নাম বা নম্বর" className="h-full min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none" />
          <MicButton onText={setQ} className="size-8 shrink-0" />
        </label>
        <ul className="flex-1 divide-y overflow-y-auto">
          {list.map((x) => (
            <li key={x.number}>
              <button type="button" onClick={() => go(x.number)} aria-current={x.number === surah ? "true" : undefined} className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#f4f8fa]", x.number === surah && "bg-[#e7f3fa]")}>
                <span className="grid size-9 shrink-0 rotate-45 place-items-center rounded-lg bg-[#e7f3fa]"><span className="-rotate-45 text-[12.5px] font-bold text-primary">{toBnDigits(x.number)}</span></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0d3550]">{x.name_bn}</span><span className="block text-[12.5px] text-muted-foreground">{toBnDigits(x.ayah_count)} আয়াত</span></span>
                {x.number === surah && playing ? <Pause className="size-4 text-primary" /> : <Play className="size-4 text-muted-foreground" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
