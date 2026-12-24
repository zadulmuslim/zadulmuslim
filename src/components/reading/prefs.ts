"use client";

/**
 * One set of reading and listening preferences for the whole site: Arabic size
 * and font, Bengali font and size, translation / pronunciation / Arabic shown,
 * voice (male by default), speed and Quran reciter. Kept in the browser and,
 * for a signed-in reader, in their account – the account copy wins on load.
 */
export type Voice = "male" | "female";
export interface Prefs {
  k: number; font: "amiri" | "naskh" | "uthmani"; tr: boolean; pr: boolean; ar: boolean;
  voice: Voice; rate: number; reciter: string; textK: number; bnFont: "serif" | "sans" | "hind";
  /** A specific device voice chosen by name; empty means pick by `voice`. */
  arVoice: string; bnVoice: string;
}
export const DEFAULT_PREFS: Prefs = { k: 1, font: "amiri", tr: true, pr: true, ar: true, voice: "male", rate: 1, reciter: "Alafasy_128kbps", textK: 1, bnFont: "serif", arVoice: "", bnVoice: "" };

export const AR_FONTS: { v: Prefs["font"]; label: string; stack: string }[] = [
  { v: "amiri", label: "আমিরি", stack: '"Amiri", "Scheherazade New", serif' },
  { v: "naskh", label: "নাসখ", stack: '"Noto Naskh Arabic", "Amiri", serif' },
  { v: "uthmani", label: "উসমানী", stack: '"Amiri Quran", "Amiri", serif' },
];
export const BN_FONTS: { v: Prefs["bnFont"]; label: string; stack: string }[] = [
  { v: "serif", label: "নোটো সেরিফ", stack: '"Noto Serif Bengali", "Noto Sans Bengali", Georgia, serif' },
  { v: "sans", label: "নোটো সান্স", stack: '"Noto Sans Bengali", "Noto Serif Bengali", sans-serif' },
  { v: "hind", label: "হিন্দ শিলিগুড়ি", stack: '"Hind Siliguri", "Noto Sans Bengali", sans-serif' },
];
export const VOICES: { v: Voice; label: string; hint: string }[] = [
  { v: "male", label: "পুরুষ কণ্ঠ", hint: "ডিভাইসে পুরুষ কণ্ঠ থাকলে সেটি, না থাকলে গাঢ় স্বরে" },
  { v: "female", label: "নারী কণ্ঠ", hint: "ডিভাইসের নারী কণ্ঠে পড়ে শোনাবে" },
];

const KEY = "zm-read-prefs";
const CHANGE = "zm-prefs-change";
let state: Prefs | null = null;

function readLocal(): Prefs {
  const p: Prefs = { ...DEFAULT_PREFS };
  try { Object.assign(p, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch {}
  try { const q = JSON.parse(localStorage.getItem("zm-quran-prefs") ?? "{}"); if (q.reciter) p.reciter = q.reciter; } catch {}
  try { const t = Number(localStorage.getItem("zm-text-k")); if (t) p.textK = t; } catch {}
  return p;
}
function writeLocal(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    const q = JSON.parse(localStorage.getItem("zm-quran-prefs") ?? "{}");
    localStorage.setItem("zm-quran-prefs", JSON.stringify({ ...q, reciter: p.reciter }));
    localStorage.setItem("zm-text-k", String(p.textK));
  } catch {}
}

export function getPrefs(): Prefs {
  if (!state) state = typeof window === "undefined" ? { ...DEFAULT_PREFS } : readLocal();
  return state;
}

export function applyPrefs(p: Prefs) {
  const h = document.documentElement;
  h.style.setProperty("--ar-k", String(p.k));
  h.style.setProperty("--font-arabic", AR_FONTS.find((f) => f.v === p.font)?.stack ?? AR_FONTS[0]!.stack);
  h.style.setProperty("--read-k", String(p.textK));
  if (p.bnFont === "serif") h.style.removeProperty("--font-sans");
  else h.style.setProperty("--font-sans", BN_FONTS.find((f) => f.v === p.bnFont)!.stack);
  h.classList.toggle("zm-hide-tr", !p.tr);
  h.classList.toggle("zm-hide-pr", !p.pr);
  h.classList.toggle("zm-hide-ar", !p.ar);
}

let signedIn = false;
let timer: ReturnType<typeof setTimeout> | undefined;
function pushToAccount(p: Prefs) {
  if (!signedIn) return;
  clearTimeout(timer);
  timer = setTimeout(() => { fetch("/api/account/preferences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }).catch(() => {}); }, 600);
}

/** Change some preferences everywhere at once. */
export function setPrefs(patch: Partial<Prefs>) {
  const next = { ...getPrefs(), ...patch };
  state = next;
  writeLocal(next);
  applyPrefs(next);
  pushToAccount(next);
  window.dispatchEvent(new CustomEvent(CHANGE, { detail: next }));
}

export function onPrefs(fn: (p: Prefs) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Prefs>).detail);
  window.addEventListener(CHANGE, h);
  return () => window.removeEventListener(CHANGE, h);
}

/** Runs once per page load: applies the saved settings, then the account's if signed in. */
let booted = false;
export async function bootPrefs(): Promise<{ signedIn: boolean }> {
  const local = getPrefs();
  applyPrefs(local);
  if (booted) return { signedIn };
  booted = true;
  try {
    const r = await fetch("/api/account/preferences", { cache: "no-store" });
    const j = (await r.json()) as { signedIn: boolean; prefs: Partial<Prefs> | null };
    signedIn = j.signedIn;
    if (j.signedIn && j.prefs) {
      const next = { ...local, ...j.prefs };
      state = next;
      writeLocal(next);
      applyPrefs(next);
      window.dispatchEvent(new CustomEvent(CHANGE, { detail: next }));
    }
  } catch {}
  return { signedIn };
}
export const isSignedIn = () => signedIn;
