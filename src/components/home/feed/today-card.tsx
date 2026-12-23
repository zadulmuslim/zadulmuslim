import Link from "next/link";
import { HijriDate } from "@/components/layout/hijri-date";
import { toBnDigits } from "@/lib/utils";

type DailyAyah = { surah: number; ayah: number; surahName: string; textAr: string; textBn: string } | null;

/** Right-rail card: today's date in both calendars and one ayah to carry through the day. */
export function TodayCard({ ayah }: { ayah: DailyAyah }) {
  return (
    <section aria-labelledby="today-title" className="surface overflow-hidden">
      <div className="px-4 pt-3">
        <h2 id="today-title" className="text-base font-semibold">আজকের আয়াত</h2>
        <HijriDate className="text-xs text-muted-foreground" />
      </div>
      {ayah ? (
        <figure className="px-4 pb-4 pt-3">
          <blockquote>
            <p lang="ar" dir="rtl" className="border-r-2 border-accent pr-3 font-quran text-[22px] leading-[2.1] text-foreground">{ayah.textAr}</p>
            <p className="mt-3 text-[15px] leading-relaxed">{ayah.textBn}</p>
          </blockquote>
          <figcaption className="mt-2 text-xs text-muted-foreground">
            <Link href={`/quran/${ayah.surah}#a-${ayah.ayah}`} className="font-medium text-primary hover:underline">
              সূরা {ayah.surahName}, আয়াত {toBnDigits(ayah.ayah)}
            </Link>
          </figcaption>
        </figure>
      ) : (
        <p className="px-4 pb-4 pt-2 text-sm text-muted-foreground"><Link href="/quran" className="text-primary hover:underline">কুরআন পড়ুন</Link></p>
      )}
    </section>
  );
}
