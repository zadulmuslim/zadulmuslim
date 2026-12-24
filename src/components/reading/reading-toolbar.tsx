"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Loader2, Minus, Pause, Plus, Printer, Settings2, Play } from "lucide-react";
import { speak, stopAll } from "@/components/reading/arabic-tools";
import { getPrefs, onPrefs, setPrefs } from "@/components/reading/prefs";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { cn, toBnDigits } from "@/lib/utils";


/** Thin bar at the top of the page showing how far the reader is. */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const el = document.getElementById(targetId);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setP(Math.max(0, Math.min(1, total > 0 ? -r.top / total : 1)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [targetId]);
  return <div aria-hidden className="fixed inset-x-0 top-[var(--nav-h)] z-30 h-[2px] bg-[#0b5f8a]/10 print:hidden"><div className="h-full rounded-r-full bg-gradient-to-r from-[#0b5f8a] to-[#2b8fc6] transition-[width] duration-100" style={{ width: `${p * 100}%` }} /></div>;
}

/** Text size, listen (male voice by default), print and copy link for an article or answer. */
export function ReadingToolbar({ targetId, className }: { targetId: string; className?: string }) {
  const [k, setK] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { setK(getPrefs().textK); const off = onPrefs((p) => setK(p.textK)); return () => { off(); stopAll(); }; }, []);
  const size = (d: number) => setPrefs({ textK: Math.min(1.4, Math.max(0.85, Math.round((k + d) * 100) / 100)) });

  function listen() {
    if (speaking) { stopAll(); setSpeaking(false); setLoading(false); return; }
    const el = document.getElementById(targetId);
    // Read the Bengali only: Arabic quotes would be mispronounced by a Bengali voice.
    const text = (el?.innerText ?? "").split(/\n+/).filter((l) => !/^[\u0600-\u06FF\s\u064B-\u065F.,،؛]+$/.test(l)).join("\n");
    setMsg(null); setSpeaking(true);
    speak(text, "bn", () => { setSpeaking(false); setLoading(false); }, setMsg);
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(location.href.split("#")[0]!); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {}
  }

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-[13.5px] font-semibold text-[#0d3550] hover:border-primary";
  return (
    <div className={cn("print:hidden", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={listen} aria-pressed={speaking} className={cn(btn, speaking && "border-primary bg-[#e7f3fa] text-primary")}>{speaking ? (loading ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />) : <Play className="size-4" />}{speaking ? "থামান" : "শুনুন"}</button>
        <span className="inline-flex h-9 items-center rounded-full border bg-white">
          <button type="button" onClick={() => size(-0.05)} aria-label="লেখা ছোট করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><Minus className="size-4" /></button>
          <span className="min-w-12 text-center text-[13px] font-semibold tabular-nums text-[#0d3550]">{toBnDigits(Math.round(k * 100))}%</span>
          <button type="button" onClick={() => size(0.05)} aria-label="লেখা বড় করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><Plus className="size-4" /></button>
        </span>
        <button type="button" onClick={() => window.print()} className={btn}><Printer className="size-4" /><span className="max-sm:sr-only">প্রিন্ট</span></button>
        <button type="button" onClick={copyLink} className={btn}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Link2 className="size-4" />}<span className="max-sm:sr-only">{copied ? "কপি হয়েছে" : "লিংক"}</span></button>
        <button type="button" onClick={openReadingSettings} aria-label="পড়া ও শোনার সেটিং" title="পড়া ও শোনার সেটিং" className={btn}><Settings2 className="size-4" /></button>
      </div>
      {msg && <p role="status" className="mt-2 rounded-lg bg-[#fdf8ec] px-3 py-2 text-[13px] text-[#7a520f]">{msg}</p>}
    </div>
  );
}
