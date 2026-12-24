"use client";
// Shared by ArabicActions (buttons) and ArabicText (the passage): listening,
// reading aloud and the memorisation check, linked by a passage id.

export const AR_EVENT = "zm-arabic";
export type ArEvent =
  | { pid: string; type: "test" }
  | { pid: string; type: "playing"; on: boolean }
  | { pid: string; type: "msg"; text: string };
export const emit = (e: ArEvent) => window.dispatchEvent(new CustomEvent<ArEvent>(AR_EVENT, { detail: e }));

export function normAr(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, "\u0627")
    .replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647").replace(/\u0624/g, "\u0648").replace(/\u0626/g, "\u064A")
    .replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();
}

/** Which words of the passage were said, in order (longest common subsequence). */
export function matchWords(text: string, said: string) {
  const words = text.split(/\s+/).filter(Boolean);
  const a = words.map(normAr), b = normAr(said).split(" ");
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] && a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const hit = a.map((w) => !w); // punctuation-only tokens count as matched
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] && a[i] === b[j]) { hit[i] = true; i++; j++; } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++; else j++;
  }
  const real = a.filter(Boolean).length;
  return { words, hit, score: real ? Math.round((hit.filter((h, k) => h && a[k]).length / real) * 100) : 0 };
}

let current: { stop: () => void } | null = null;
export function stopAll() { current?.stop(); current = null; }

/** Reads text aloud with the device's voice for the language (ar or bn). */
export function speak(text: string, lang: "ar" | "bn", onEnd: () => void, onError: (msg: string) => void) {
  stopAll();
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return onError("এই ব্রাউজারে পড়ে শোনানোর সুবিধা নেই।");
  const pick = () => synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  const go = () => {
    const voice = pick();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "ar" ? "ar-SA" : "bn-BD";
    if (voice) u.voice = voice;
    u.rate = lang === "ar" ? 0.85 : 0.95;
    u.onend = onEnd;
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") onError(lang === "ar" ? "এই ডিভাইসে আরবি কণ্ঠ পাওয়া যায়নি। ফোনের সেটিং থেকে Google Text-to-speech-এ আরবি ভাষা যোগ করুন।" : "এই ডিভাইসে বাংলা কণ্ঠ পাওয়া যায়নি।"); onEnd(); };
    current = { stop: () => synth.cancel() };
    synth.speak(u);
  };
  if (synth.getVoices().length) go();
  else { synth.onvoiceschanged = () => { synth.onvoiceschanged = null; go(); }; setTimeout(() => { if (!current) go(); }, 600); }
}

const pad = (n: number) => String(n).padStart(3, "0");
/** Plays ayahs one after another with the reciter chosen in the Quran reader. */
export function playAyahs(ref: [number, number, number?], onEnd: () => void, onError: (msg: string) => void) {
  stopAll();
  let reciter = "Alafasy_128kbps";
  try { reciter = JSON.parse(localStorage.getItem("zm-quran-prefs") ?? "{}").reciter || reciter; } catch {}
  const [s, from, to = from] = ref;
  const audio = new Audio();
  let n = from, stopped = false;
  const next = () => {
    if (stopped || n > to) { current = null; return onEnd(); }
    audio.src = `https://everyayah.com/data/${reciter}/${pad(s)}${pad(n)}.mp3`;
    n++;
    audio.play().catch(() => { onError("তিলাওয়াত চালু করা যায়নি। ইন্টারনেট সংযোগ দেখুন।"); onEnd(); });
  };
  audio.onended = next;
  current = { stop: () => { stopped = true; audio.pause(); } };
  next();
}

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
/** Listens for Arabic recitation; resolves with what was heard. */
export function listenArabic(onState: (s: "listening" | "idle") => void, onDone: (said: string) => void, onError: (msg: string) => void): (() => void) | null {
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const C = W.SpeechRecognition || W.webkitSpeechRecognition;
  if (!C) { onError("এই ব্রাউজারে কণ্ঠ শনাক্তকরণ নেই। Chrome-এ চেষ্টা করুন।"); return null; }
  const r = new C();
  r.lang = "ar-SA"; r.interimResults = false; r.continuous = true;
  let said = "";
  r.onresult = (e) => { said = Array.from(e.results).map((x) => x[0].transcript).join(" "); };
  r.onend = () => { onState("idle"); if (said) onDone(said); else onError("কিছু শোনা যায়নি। আবার পড়ুন।"); };
  r.onerror = (e) => onError(e.error === "not-allowed" ? "মাইক্রোফোনের অনুমতি দিন।" : "শোনা যায়নি। আবার চেষ্টা করুন।");
  onState("listening");
  r.start();
  return () => r.stop();
}
