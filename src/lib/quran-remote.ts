import "server-only";

/** Bengali tafsirs and extra translations, read from the public quran.com API and cached at the edge. */
export const TAFSIRS = [
  { id: 165, name: "তাফসীর আহসানুল বায়ান" },
  { id: 166, name: "তাফসীর আবু বকর যাকারিয়া" },
  { id: 164, name: "তাফসীর ইবনে কাসীর" },
  { id: 381, name: "তাফসীর ফাতহুল মাজীদ" },
] as const;

export const TRANSLATIONS = [
  { id: 0, name: "ড. আবু বকর মুহাম্মাদ যাকারিয়া" }, // stored in our own database
  { id: 161, name: "তাইসীরুল কুরআন" },
  { id: 162, name: "রাওয়াইউল বায়ান" },
  { id: 163, name: "শেখ মুজিবুর রহমান" },
  { id: 20, name: "English – Saheeh International" },
] as const;

const API = "https://api.quran.com/api/v4";

export async function fetchTafsir(id: number, surah: number, ayah: number): Promise<string | null> {
  const res = await fetch(`${API}/tafsirs/${id}/by_ayah/${surah}:${ayah}`, { headers: { accept: "application/json" }, cf: { cacheTtl: 2592000, cacheEverything: true } } as RequestInit);
  if (!res.ok) return null;
  const data = (await res.json()) as { tafsir?: { text?: string } };
  return data.tafsir?.text ?? null;
}

export async function fetchTranslation(id: number, surah: number): Promise<string[] | null> {
  const res = await fetch(`${API}/quran/translations/${id}?chapter_number=${surah}`, { headers: { accept: "application/json" }, cf: { cacheTtl: 2592000, cacheEverything: true } } as RequestInit);
  if (!res.ok) return null;
  const data = (await res.json()) as { translations?: { text: string }[] };
  return (data.translations ?? []).map((t) => t.text.replace(/<sup[^>]*>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
}

/** Keeps simple formatting from tafsir HTML and drops everything else (scripts, styles, attributes). */
export function cleanTafsirHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(\/?)(p|br|b|strong|i|em|h[1-6]|ul|ol|li|blockquote|span)(\s[^>]*)?>/gi, (_m, slash, tag) => `<${slash}${tag.toLowerCase().replace(/^h[1-6]$/, "h4").replace(/^span$/, "span")}>`)
    .replace(/<(?!\/?(p|br|b|strong|i|em|h4|ul|ol|li|blockquote|span)>)[^>]*>/gi, "");
}
