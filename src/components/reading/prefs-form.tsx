"use client";

import { useEffect, useState } from "react";
import { Loader2, Pause, RotateCcw, Play } from "lucide-react";
import { AR_FONTS, BN_FONTS, DEFAULT_PREFS, VOICES, getPrefs, onPrefs, setPrefs, type Prefs } from "@/components/reading/prefs";
import { speak, stopAll } from "@/components/reading/arabic-tools";
import { RECITERS } from "@/data/reciters";
import { cn, toBnDigits } from "@/lib/utils";

const SAMPLE = { ar: "إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى", bn: "সকল কাজ নিয়তের উপর নির্ভরশীল। প্রত্যেক ব্যক্তি তা-ই পাবে, যার সে নিয়ত করেছে।" };

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[#edf2f6] pt-5 first:border-0 first:pt-0">
      <h3 className="text-[15px] font-bold text-[#0d3550]">{title}</h3>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}
function Toggle({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span><span className="block text-[15px] font-semibold text-[#0d3550]">{label}</span>{hint && <span className="block text-[13px] text-muted-foreground">{hint}</span>}</span>
      <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-primary" : "bg-[#cfd8de]")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", on ? "left-[22px]" : "left-0.5")} />
      </button>
    </label>
  );
}
function Slider({ id, label, value, min, max, step, set }: { id: string; label: string; value: number; min: number; max: number; step: number; set: (v: number) => void }) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-[15px] font-semibold text-[#0d3550]">{label}<span className="tabular-nums text-primary">{toBnDigits(Math.round(value * 100))}%</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="mt-2 w-full accent-[#0b5f8a]" />
    </div>
  );
}

/** Every reading and listening option; used in the quick sheet and the account's customisation page. */
export function PrefsForm({ full = false }: { full?: boolean }) {
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  const [play, setPlay] = useState<null | "ar" | "bn">(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { setP(getPrefs()); return onPrefs(setP); }, []);
  useEffect(() => () => stopAll(), []);
  const up = (patch: Partial<Prefs>) => setPrefs(patch);

  function test(lang: "ar" | "bn") {
    if (play) { stopAll(); const was = play; setPlay(null); setLoading(false); if (was === lang) return; }
    setMsg(null); setPlay(lang);
    speak(lang === "ar" ? SAMPLE.ar : SAMPLE.bn, lang, () => { setPlay(null); setLoading(false); }, setMsg);
  }

  return (
    <div className="space-y-5">
      <Group title="আরবি লেখা">
        <p lang="ar" dir="rtl" className="zm-ar rounded-xl bg-[#f4f8fa] px-4 py-3 text-center font-arabic text-[length:calc(26px*var(--ar-k,1))] leading-[2] text-[#0d3550]">{SAMPLE.ar}</p>
        <Slider id="pf-k" label="আরবির আকার" value={p.k} min={0.8} max={1.6} step={0.05} set={(k) => up({ k })} />
        <div role="radiogroup" aria-label="আরবি ফন্ট" className="grid grid-cols-3 gap-2">
          {AR_FONTS.map((f) => (
            <button key={f.v} type="button" role="radio" aria-checked={p.font === f.v} onClick={() => up({ font: f.v })} className={cn("rounded-xl border px-2 py-2.5 text-center", p.font === f.v ? "border-primary bg-[#e7f3fa] text-primary" : "hover:border-primary/50")}>
              <span lang="ar" className="block text-[20px] leading-tight" style={{ fontFamily: f.stack }}>بِسْمِ اللَّهِ</span>
              <span className="mt-1 block text-[13px] font-semibold">{f.label}</span>
            </button>
          ))}
        </div>
        <Toggle label="আরবি দেখান" hint="হাদীস, দু'আ ও শিক্ষা অংশে আরবি মূল লেখা" on={p.ar} set={(ar) => up({ ar })} />
        <Toggle label="বাংলা অনুবাদ দেখান" on={p.tr} set={(tr) => up({ tr })} />
        <Toggle label="বাংলা উচ্চারণ দেখান" on={p.pr} set={(pr) => up({ pr })} />
      </Group>

      <Group title="কণ্ঠ ও শোনা">
        <div role="radiogroup" aria-label="কণ্ঠ" className="grid grid-cols-2 gap-2">
          {VOICES.map((v) => (
            <button key={v.v} type="button" role="radio" aria-checked={p.voice === v.v} onClick={() => up({ voice: v.v })} className={cn("rounded-xl border px-3 py-2.5 text-left", p.voice === v.v ? "border-primary bg-[#e7f3fa]" : "hover:border-primary/50")}>
              <span className={cn("block text-[14.5px] font-bold", p.voice === v.v ? "text-primary" : "text-[#0d3550]")}>{v.label}</span>
              <span className="block text-[12.5px] leading-snug text-muted-foreground">{v.hint}</span>
            </button>
          ))}
        </div>
        <Slider id="pf-rate" label="শোনার গতি" value={p.rate} min={0.7} max={1.5} step={0.05} set={(rate) => up({ rate })} />
        <div className="flex flex-wrap gap-2">
          {(["ar", "bn"] as const).map((l) => (
            <button key={l} type="button" onClick={() => test(l)} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold", play === l ? "border-primary bg-[#e7f3fa] text-primary" : "text-[#0d3550] hover:border-primary")}>
              {play === l ? (loading ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />) : <Play className="size-4" />}
              {l === "ar" ? "আরবি শুনে দেখুন" : "বাংলা শুনে দেখুন"}
            </button>
          ))}
        </div>
        {msg && <p role="status" className="rounded-lg bg-[#fdf8ec] px-3 py-2 text-[13px] text-[#7a520f]">{msg}</p>}
        <div>
          <label htmlFor="pf-reciter" className="text-[15px] font-semibold text-[#0d3550]">কুরআন তিলাওয়াতের কারী</label>
          <select id="pf-reciter" value={p.reciter} onChange={(e) => up({ reciter: e.target.value })} className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-[15px]">
            {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
      </Group>

      {full && (
        <Group title="বাংলা লেখা">
          <div role="radiogroup" aria-label="বাংলা ফন্ট" className="grid grid-cols-3 gap-2">
            {BN_FONTS.map((f) => (
              <button key={f.v} type="button" role="radio" aria-checked={p.bnFont === f.v} onClick={() => up({ bnFont: f.v })} className={cn("rounded-xl border px-2 py-2.5 text-center", p.bnFont === f.v ? "border-primary bg-[#e7f3fa] text-primary" : "hover:border-primary/50")}>
                <span className="block text-[18px] leading-tight" style={{ fontFamily: f.stack }}>বিসমিল্লাহ</span>
                <span className="mt-1 block text-[12.5px] font-semibold">{f.label}</span>
              </button>
            ))}
          </div>
          <Slider id="pf-text" label="প্রবন্ধ ও উত্তরের লেখার আকার" value={p.textK} min={0.85} max={1.4} step={0.05} set={(textK) => up({ textK })} />
        </Group>
      )}

      <button type="button" onClick={() => up(DEFAULT_PREFS)} className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-[14px] font-semibold text-[#0d3550] hover:border-primary"><RotateCcw className="size-4" aria-hidden />সব আগের মতো করুন</button>
    </div>
  );
}
