"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, Minus, Pause, Plus, Printer, Volume2 } from "lucide-react";
import { stopAll } from "@/components/reading/arabic-tools";
import { cn, toBnDigits } from "@/lib/utils";

const KEY = "zm-text-k";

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
  return <div aria-hidden className="fixed inset-x-0 top-[var(--nav-h)] z-30 h-[3px] bg-transparent print:hidden"><div className="h-full bg-[#e6b740] transition-[width] duration-100" style={{ width: `${p * 100}%` }} /></div>;
}

/** Text size, listen (Bengali voice), print and copy link for an article or answer. */
export function ReadingToolbar({ targetId, className }: { targetId: string; className?: string }) {
  const [k, setK] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const cancel = useRef(false);

  useEffect(() => {
    let v = 1;
    try { v = Number(localStorage.getItem(KEY)) || 1; } catch {}
    setK(v);
    document.documentElement.style.setProperty("--read-k", String(v));
    return () => { cancel.current = true; window.speechSynthesis?.cancel(); };
  }, []);
  function size(d: number) {
    const v = Math.min(1.4, Math.max(0.85, Math.round((k + d) * 100) / 100));
    setK(v);
    document.documentElement.style.setProperty("--read-k", String(v));
    try { localStorage.setItem(KEY, String(v)); } catch {}
  }

  function listen() {
    const synth = window.speechSynthesis;
    if (speaking) { cancel.current = true; synth?.cancel(); setSpeaking(false); return; }
    if (!synth) return setMsg("এই ব্রাউজারে পড়ে শোনানোর সুবিধা নেই।");
    stopAll();
    const text = document.getElementById(targetId)?.innerText ?? "";
    // Chrome stops long utterances, so read sentence by sentence.
    const parts = text.split(/(?<=[।?!.\n])\s+/).map((s) => s.trim()).filter((s) => s && !/^[\u0600-\u06FF\s\u064B-\u065F]+$/.test(s));
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("bn"));
    cancel.current = false;
    setSpeaking(true);
    let i = 0;
    const next = () => {
      if (cancel.current || i >= parts.length) { setSpeaking(false); return; }
      const u = new SpeechSynthesisUtterance(parts[i++]!);
      u.lang = "bn-BD";
      if (voice) u.voice = voice;
      u.onend = next;
      u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") setMsg("এই ডিভাইসে বাংলা কণ্ঠ পাওয়া যায়নি। ফোনের সেটিং থেকে Google Text-to-speech-এ বাংলা যোগ করুন।"); setSpeaking(false); };
      synth.speak(u);
    };
    next();
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(location.href.split("#")[0]!); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {}
  }

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-[13.5px] font-semibold text-[#0d3550] hover:border-primary";
  return (
    <div className={cn("print:hidden", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={listen} aria-pressed={speaking} className={cn(btn, speaking && "border-primary bg-[#e7f3fa] text-primary")}>{speaking ? <Pause className="size-4" /> : <Volume2 className="size-4" />}{speaking ? "থামান" : "শুনুন"}</button>
        <span className="inline-flex h-9 items-center rounded-full border bg-white">
          <button type="button" onClick={() => size(-0.05)} aria-label="লেখা ছোট করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><Minus className="size-4" /></button>
          <span className="min-w-12 text-center text-[13px] font-semibold tabular-nums text-[#0d3550]">{toBnDigits(Math.round(k * 100))}%</span>
          <button type="button" onClick={() => size(0.05)} aria-label="লেখা বড় করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><Plus className="size-4" /></button>
        </span>
        <button type="button" onClick={() => window.print()} className={btn}><Printer className="size-4" /><span className="max-sm:sr-only">প্রিন্ট</span></button>
        <button type="button" onClick={copyLink} className={btn}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Link2 className="size-4" />}<span className="max-sm:sr-only">{copied ? "কপি হয়েছে" : "লিংক"}</span></button>
      </div>
      {msg && <p role="status" className="mt-2 rounded-lg bg-[#fdf8ec] px-3 py-2 text-[13px] text-[#7a520f]">{msg}</p>}
    </div>
  );
}
