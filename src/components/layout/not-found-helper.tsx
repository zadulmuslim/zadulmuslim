"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Search, Sparkles } from "lucide-react";
import { MicButton } from "@/components/search/mic-button";

/** Every top-level section, with the spellings people tend to type. */
const ROUTES: { href: string; label: string; keys: string[] }[] = [
  { href: "/quran", label: "আল কুরআন", keys: ["quran", "koran", "kuran", "quraan", "surah", "sura"] },
  { href: "/hadith", label: "হাদীস", keys: ["hadith", "hadis", "hadees", "hadeeth", "hadit"] },
  { href: "/qa", label: "প্রশ্নোত্তর", keys: ["qa", "question", "fatwa", "masala", "masail", "prosno"] },
  { href: "/articles", label: "প্রবন্ধ", keys: ["articles", "article", "probondho", "blog"] },
  { href: "/salat", label: "নামাজ শিক্ষা", keys: ["salat", "salah", "namaz", "namaj", "namazshikkha", "prayer"] },
  { href: "/prayer-times", label: "নামাজের সময়", keys: ["prayertimes", "prayertime", "waqt", "times", "somoy"] },
  { href: "/dua", label: "দু'আ ও যিকির", keys: ["dua", "doa", "doya", "zikir", "dhikr", "azkar"] },
  { href: "/seerah", label: "সীরাত", keys: ["seerah", "sirat", "sira", "seerat"] },
  { href: "/biography", label: "জীবনী", keys: ["biography", "jiboni", "bio"] },
  { href: "/library", label: "লাইব্রেরি", keys: ["library", "books", "book", "boi"] },
  { href: "/lectures", label: "অডিও-ভিডিও", keys: ["lectures", "lecture", "video", "audio", "boyan", "waz"] },
  { href: "/zakat", label: "যাকাত হিসাব", keys: ["zakat", "jakat", "zakah"] },
  { href: "/mirath", label: "মিরাছ ক্যালকুলেটর", keys: ["mirath", "miras", "inheritance", "faraid"] },
  { href: "/tasbih", label: "তাসবীহ", keys: ["tasbih", "tasbeeh", "counter"] },
  { href: "/qibla", label: "কিবলা", keys: ["qibla", "kibla", "qiblah"] },
  { href: "/names", label: "ইসলামিক নাম", keys: ["names", "name", "nam", "islamicname"] },
  { href: "/quiz", label: "ইসলামী কুইজ", keys: ["quiz", "kuiz", "game"] },
  { href: "/sunnah", label: "সুন্নাহ", keys: ["sunnah", "sunnat", "sunna"] },
  { href: "/hajj", label: "হজ্জ ও উমরা", keys: ["hajj", "haj", "umrah", "umra"] },
  { href: "/ask", label: "প্রশ্ন করুন", keys: ["ask", "question"] },
  { href: "/search", label: "অনুসন্ধান", keys: ["search", "khoj"] },
  { href: "/contact", label: "যোগাযোগ", keys: ["contact", "jogajog"] },
  { href: "/about", label: "আমাদের সম্পর্কে", keys: ["about"] },
];

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}

function guess(path: string) {
  const seg = decodeURIComponent(path.split("/")[1] ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (!seg) return [];
  return ROUTES.map((r) => ({ r, d: Math.min(...r.keys.map((k) => distance(seg, k) / Math.max(k.length, 3))) }))
    .filter((x) => x.d <= 0.5)
    .sort((a, b) => a.d - b.d)
    .slice(0, 2)
    .map((x) => x.r);
}

export function NotFoundHelper() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const matches = guess(pathname);
  const words = decodeURIComponent(pathname).split(/[/\-_]+/).filter((w) => /[\u0980-\u09FF]/.test(w)).join(" ");

  return (
    <div className="mt-7 space-y-5">
      {matches.length > 0 && (
        <div className="rounded-2xl border border-[#f0dcae] bg-[#fdf8ec] p-4 text-left">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-[#7a520f]"><Sparkles className="size-4" aria-hidden />আপনি কি এটা খুঁজছিলেন?</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {matches.map((m) => (
              <Link key={m.href} href={m.href} className="rounded-full bg-primary px-4 py-2 text-[15px] font-semibold text-white hover:bg-primary/90">{m.label}</Link>
            ))}
          </div>
        </div>
      )}

      <form action="/search" role="search" className="flex items-center gap-2 rounded-full border bg-white p-1.5 pl-4 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <label htmlFor="nf-q" className="sr-only">সাইটে খুঁজুন</label>
        <input id="nf-q" name="q" defaultValue={words} placeholder="কুরআন, হাদীস, মাসআলা খুঁজুন…" className="h-10 min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none" />
        <MicButton submitForm />
        <button className="h-10 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-white">খুঁজুন</button>
      </form>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push("/"))} className="inline-flex h-11 items-center gap-2 rounded-xl border bg-white px-4 text-[15px] font-semibold text-[#0d3550] hover:border-primary">
          <ArrowLeft className="size-4" aria-hidden />আগের পাতায় ফিরুন
        </button>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-[15px] font-semibold text-white hover:bg-primary/90">হোমপেজে যান</Link>
      </div>
      <p className="text-[13px] text-muted-foreground">
        লিংকটি আমাদের সাইটের কোথাও থেকে এসে থাকলে{" "}
        <Link href={`/contact?topic=technical&page=${encodeURIComponent(pathname)}`} className="font-medium text-primary underline">আমাদের জানান</Link>, ঠিক করে দেব।
      </p>
    </div>
  );
}
