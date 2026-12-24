"use client";

import { useEffect, useState } from "react";
import { BookOpenText, ChevronDown, Headphones, Languages, Pause, Play, RotateCcw, Type } from "lucide-react";
import { AR_FONTS, BN_FONTS, DEFAULT_PREFS, getPrefs, onPrefs, setPrefs, type Prefs } from "@/components/reading/prefs";
import { deviceVoices, speak, stopAll, voiceGender } from "@/components/reading/arabic-tools";
import { RECITERS } from "@/data/reciters";
import { cn, toBnDigits } from "@/lib/utils";
import { useDialog } from "@/components/ui/dialogs";

const SAMPLE = { ar: "إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى", bn: "সকল কাজ নিয়তের উপর নির্ভরশীল। প্রত্যেক ব্যক্তি তা-ই পাবে, যার সে নিয়ত করেছে।" };
export type PrefsFocus = "arabic" | "quran" | "reading";
type SectionId = "arabic" | "voice" | "quran" | "bangla";
const ORDER: Record<PrefsFocus, SectionId[]> = {
  arabic: ["arabic", "voice", "bangla", "quran"],
  quran: ["quran", "arabic", "voice", "bangla"],
  reading: ["bangla", "voice", "arabic", "quran"],
};

/** A LinkedIn-settings style group: a header row, then rows split by full-width dividers. */
function Section({ icon: Icon, title, summary, children, open, onToggle }: { icon: typeof Type; title: string; summary: string; children: React.ReactNode; open: boolean; onToggle?: () => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-white">
      <button type="button" onClick={onToggle} disabled={!onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-left enabled:hover:bg-[#f6f9fb]">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e7f3fa] text-primary"><Icon className="size-5" aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-bold text-[#0d3550]">{title}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{summary}</span>
        </span>
        {onToggle && <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />}
      </button>
      {open && <div className="divide-y border-t">{children}</div>}
    </section>
  );
}
function Row({ label, hint, children, stack = false }: { label: string; hint?: string; children: React.ReactNode; stack?: boolean }) {
  return (
    <div className={cn("px-4 py-3.5", !stack && "flex items-center justify-between gap-4")}>
      <div className="min-w-0">
        <p className="text-[14.5px] font-semibold text-foreground">{label}</p>
        {hint && <p className="text-[12.5px] leading-snug text-muted-foreground">{hint}</p>}
      </div>
      <div className={cn(stack ? "mt-2.5" : "shrink-0")}>{children}</div>
    </div>
  );
}
function Switch({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={cn("relative h-6 w-11 rounded-full transition-colors", on ? "bg-primary" : "bg-[#cfd8de]")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}
function Stepper({ value, min, max, step, set, label }: { value: number; min: number; max: number; step: number; set: (v: number) => void; label: string }) {
  const go = (d: number) => set(Math.min(max, Math.max(min, Math.round((value + d) * 100) / 100)));
  const b = "grid size-9 place-items-center rounded-full text-lg font-semibold text-[#0d3550] hover:bg-muted disabled:opacity-30";
  return (
    <span className="inline-flex items-center rounded-full border" role="group" aria-label={label}>
      <button type="button" onClick={() => go(-step)} disabled={value <= min} aria-label={`${label} কমান`} className={b}>–</button>
      <span className="min-w-12 text-center text-[13.5px] font-semibold tabular-nums text-[#0d3550]">{toBnDigits(Math.round(value * 100))}%</span>
      <button type="button" onClick={() => go(step)} disabled={value >= max} aria-label={`${label} বাড়ান`} className={b}>+</button>
    </span>
  );
}
function Choice<T extends string>({ value, options, set, label }: { value: T; options: { v: T; label: string; style?: React.CSSProperties; lang?: string }[]; set: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => set(o.v)} className={cn("rounded-xl border px-2 py-2 text-center", value === o.v ? "border-primary bg-[#e7f3fa] text-primary ring-1 ring-primary" : "hover:border-primary/50")}>
          {o.lang ? <span lang={o.lang} className="block text-[19px] leading-tight" style={o.style}>بِسْمِ اللَّهِ</span> : <span className="block text-[16px] leading-tight" style={o.style}>বিসমিল্লাহ</span>}
          <span className="mt-1 block text-[12px] font-semibold">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** The device's voices for one language as a list to pick from; one voice is shown on its own, none gives a note. */
function VoicePicker({ lang, value, set }: { lang: "ar" | "bn"; value: string; set: (v: string) => void }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    const load = () => { setVoices(deviceVoices(lang)); setReady(true); };
    load();
    const synth = window.speechSynthesis;
    synth?.addEventListener?.("voiceschanged", load);
    const t = setTimeout(load, 700);
    return () => { synth?.removeEventListener?.("voiceschanged", load); clearTimeout(t); };
  }, [lang]);
  const name = lang === "ar" ? "আরবি" : "বাংলা";
  const test = (v: string) => {
    if (playing === v) { stopAll(); setPlaying(null); return; }
    setPlaying(v);
    speak(lang === "ar" ? SAMPLE.ar : SAMPLE.bn, lang, () => setPlaying(null), () => setPlaying(null), v);
  };
  const tag = (v: SpeechSynthesisVoice) => { const g = voiceGender(v); return g === "male" ? "পুরুষ" : g === "female" ? "নারী" : null; };
  if (!ready) return null;
  if (!voices.length) return <p className="rounded-lg bg-[#fdf8ec] px-3 py-2 text-[13px] text-[#7a520f]">এই ডিভাইসে {name} কণ্ঠ নেই। ফোনের সেটিং থেকে Google Text-to-speech-এ {name} ভাষা যোগ করুন।</p>;
  const current = voices.find((v) => v.name === value)?.name ?? "";
  return (
    <div className="overflow-hidden rounded-xl border">
      {voices.length > 1 && (
        <label className={cn("flex cursor-pointer items-center gap-3 border-b px-3 py-2.5", !current ? "bg-[#e7f3fa]" : "hover:bg-muted/50")}>
          <input type="radio" name={`v-${lang}`} checked={!current} onChange={() => set("")} className="size-4 accent-[#0b5f8a]" />
          <span className="flex-1 text-[14px] font-semibold">স্বয়ংক্রিয়</span>
        </label>
      )}
      {voices.map((v) => (
        <div key={v.name} className={cn("flex items-center gap-3 border-b px-3 py-2.5 last:border-0", (voices.length === 1 || current === v.name) && "bg-[#e7f3fa]")}>
          {voices.length > 1 && <input type="radio" name={`v-${lang}`} checked={current === v.name} onChange={() => set(v.name)} aria-label={v.name} className="size-4 accent-[#0b5f8a]" />}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold">{v.name}</span>
            <span className="block text-[12px] text-muted-foreground">{[tag(v), voices.length === 1 ? `এই ডিভাইসে একমাত্র ${name} কণ্ঠ` : null].filter(Boolean).join(" · ") || v.lang}</span>
          </span>
          <button type="button" onClick={() => test(v.name)} aria-label="শুনে দেখুন" title="শুনে দেখুন" className="grid size-8 shrink-0 place-items-center rounded-full text-primary hover:bg-white">{playing === v.name ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
        </div>
      ))}
    </div>
  );
}

/** Every reading and listening option, as LinkedIn-style setting groups; `focus` puts what the current page needs first. */
export function PrefsForm({ focus = "arabic", full = false }: { focus?: PrefsFocus; full?: boolean }) {
  const dialog = useDialog();
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  const order = ORDER[focus];
  const [open, setOpen] = useState<Set<SectionId>>(new Set(full ? order : order.slice(0, 2)));
  useEffect(() => { setP(getPrefs()); return onPrefs(setP); }, []);
  useEffect(() => () => stopAll(), []);
  const up = (patch: Partial<Prefs>) => setPrefs(patch);
  const toggle = (id: SectionId) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const reciter = RECITERS.find((r) => r.id === p.reciter)?.name ?? RECITERS[0].name;

  const sections: Record<SectionId, React.ReactNode> = {
    arabic: (
      <Section key="arabic" icon={Languages} title="আরবি ও অনুবাদ" summary={`${AR_FONTS.find((f) => f.v === p.font)?.label} · ${toBnDigits(Math.round(p.k * 100))}% · ${[p.ar && "আরবি", p.tr && "অনুবাদ", p.pr && "উচ্চারণ"].filter(Boolean).join(", ") || "কিছুই না"}`} open={open.has("arabic")} onToggle={() => toggle("arabic")}>
        <div className="px-4 py-4">
          <p lang="ar" dir="rtl" className="rounded-xl bg-[#f6f9fb] px-4 py-3 text-center font-arabic text-[length:calc(24px*var(--ar-k,1))] leading-[2] text-[#0d3550]">{SAMPLE.ar}</p>
        </div>
        <Row label="আরবির আকার"><Stepper value={p.k} min={0.8} max={1.6} step={0.1} set={(k) => up({ k })} label="আরবির আকার" /></Row>
        <Row label="আরবি ফন্ট" stack><Choice value={p.font} set={(font) => up({ font })} label="আরবি ফন্ট" options={AR_FONTS.map((f) => ({ v: f.v, label: f.label, lang: "ar", style: { fontFamily: f.stack } }))} /></Row>
        <Row label="আরবি দেখান" hint="হাদীস, দু'আ ও শিক্ষা অংশের মূল আরবি"><Switch on={p.ar} set={(ar) => up({ ar })} label="আরবি দেখান" /></Row>
        <Row label="বাংলা অনুবাদ দেখান"><Switch on={p.tr} set={(tr) => up({ tr })} label="বাংলা অনুবাদ দেখান" /></Row>
        <Row label="বাংলা উচ্চারণ দেখান" hint="দু'আ ও যিকিরের উচ্চারণ"><Switch on={p.pr} set={(pr) => up({ pr })} label="বাংলা উচ্চারণ দেখান" /></Row>
      </Section>
    ),
    voice: (
      <Section key="voice" icon={Headphones} title="পড়ে শোনানো" summary={`ডিভাইসের কণ্ঠ · গতি ${toBnDigits(Math.round(p.rate * 100))}%`} open={open.has("voice")} onToggle={() => toggle("voice")}>
        <Row label="আরবি কণ্ঠ" hint="হাদীস ও দু'আর আরবি এই কণ্ঠে পড়বে" stack><VoicePicker lang="ar" value={p.arVoice} set={(arVoice) => up({ arVoice })} /></Row>
        <Row label="বাংলা কণ্ঠ" hint="অনুবাদ, প্রবন্ধ ও উত্তর এই কণ্ঠে পড়বে" stack><VoicePicker lang="bn" value={p.bnVoice} set={(bnVoice) => up({ bnVoice })} /></Row>
        <Row label="শোনার গতি"><Stepper value={p.rate} min={0.7} max={1.5} step={0.1} set={(rate) => up({ rate })} label="শোনার গতি" /></Row>
      </Section>
    ),
    quran: (
      <Section key="quran" icon={BookOpenText} title="কুরআন তিলাওয়াত" summary={reciter} open={open.has("quran")} onToggle={() => toggle("quran")}>
        <div role="radiogroup" aria-label="কারী" className="divide-y">
          {RECITERS.map((r) => (
            <label key={r.id} className={cn("flex cursor-pointer items-center gap-3 px-4 py-3", p.reciter === r.id ? "bg-[#e7f3fa]" : "hover:bg-muted/50")}>
              <input type="radio" name="reciter" checked={p.reciter === r.id} onChange={() => up({ reciter: r.id })} className="size-4 accent-[#0b5f8a]" />
              <span className={cn("text-[14.5px]", p.reciter === r.id ? "font-bold text-primary" : "font-semibold")}>{r.name}</span>
            </label>
          ))}
        </div>
      </Section>
    ),
    bangla: (
      <Section key="bangla" icon={Type} title="বাংলা লেখা" summary={`${BN_FONTS.find((f) => f.v === p.bnFont)?.label} · ${toBnDigits(Math.round(p.textK * 100))}%`} open={open.has("bangla")} onToggle={() => toggle("bangla")}>
        <Row label="বাংলা ফন্ট" stack><Choice value={p.bnFont} set={(bnFont) => up({ bnFont })} label="বাংলা ফন্ট" options={BN_FONTS.map((f) => ({ v: f.v, label: f.label, style: { fontFamily: f.stack } }))} /></Row>
        <Row label="লেখার আকার" hint="প্রবন্ধ ও প্রশ্নোত্তরের মূল লেখা"><Stepper value={p.textK} min={0.85} max={1.4} step={0.05} set={(textK) => up({ textK })} label="লেখার আকার" /></Row>
      </Section>
    ),
  };

  return (
    <div className="space-y-3">
      {order.map((id) => sections[id])}
      <button type="button" onClick={async () => { if (await dialog.confirm({ title: "সব সেটিং আগের মতো করবেন?", message: "ফন্ট, আকার, কণ্ঠ ও কারীসহ আপনার সব পরিবর্তন মুছে শুরুর অবস্থায় ফিরবে।", tone: "danger", confirmText: "আগের মতো করুন", cancelText: "না" })) up({ ...DEFAULT_PREFS }); }} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"><RotateCcw className="size-4" aria-hidden />সব আগের মতো করুন</button>
    </div>
  );
}
