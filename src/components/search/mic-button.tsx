"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic } from "lucide-react";
import { cn } from "@/lib/utils";

type Rec = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/**
 * Voice input (Bengali by default). Calls `onText` with what was said; with `submitForm`
 * it fills the surrounding form's `q` field and submits it. Hidden where the browser has no speech recognition.
 */
export function MicButton({ onText, submitForm = false, lang = "bn-BD", autoStart = false, className }: { onText?: (t: string) => void; submitForm?: boolean; lang?: string; autoStart?: boolean; className?: string }) {
  const [ok, setOk] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setOk(Boolean(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);
  useEffect(() => { if (ok && autoStart) start(); }, [ok, autoStart]); // eslint-disable-line react-hooks/exhaustive-deps

  function start() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!C) return;
    if (on) return rec.current?.stop();
    const r = new C();
    r.lang = lang; r.interimResults = false;
    r.onresult = (e) => {
      const t = (e.results[0]?.[0]?.transcript ?? "").trim();
      if (!t) return;
      onText?.(t);
      if (submitForm) {
        const form = btn.current?.closest("form");
        const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
        if (form && input) { input.value = t; form.requestSubmit(); }
      }
    };
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r; setOn(true); r.start();
  }

  if (!ok) return null;
  return (
    <button ref={btn} type="button" onClick={start} aria-label={on ? "শোনা বন্ধ করুন" : "বলে খুঁজুন"} title="বলে খুঁজুন"
      className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors", on ? "bg-[#d93b30] text-white" : "bg-[#e7f3fa] text-primary hover:bg-[#d8ecf7]", className)}>
      {on ? <Loader2 className="size-[18px] animate-spin" /> : <Mic className="size-[18px]" />}
    </button>
  );
}
