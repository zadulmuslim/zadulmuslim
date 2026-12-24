import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { EditorialNote } from "@/components/content/editorial-note";
import { articlesInCategory } from "@/lib/content";
import { toBnDigits } from "@/lib/utils";

/** Landing page for an article collection (Seerah chapters, biographies). */
export async function CollectionPage({ slug, title, intro, numbered, ar, children, listTitle, after }: { slug: string; title: string; intro: string; numbered?: boolean; ar?: string; children?: React.ReactNode; listTitle?: string; after?: React.ReactNode }) {
  const { rows } = await articlesInCategory(slug);
  return (
    <section className="mx-auto max-w-5xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: title }]} />
      <div className="surface mb-6 mt-3 overflow-hidden">
        <div className="cover-band h-14" aria-hidden />
        <div className="px-5 pb-5 pt-4">
          {ar && <p lang="ar" dir="rtl" className="font-arabic text-2xl text-[#b07d22]">{ar}</p>}
          <h1 className="mt-1 text-[clamp(26px,5vw,34px)] font-bold text-[#0d3550]">{title}</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">{intro}</p>
        </div>
      </div>
      {children}
      {listTitle && <h2 className="mb-4 mt-8 text-xl font-bold text-[#0d3550]">{listTitle}</h2>}
      {rows.length === 0 ? (
        <p className="rounded-lg border bg-card px-4 py-10 text-center text-sm text-muted-foreground">এই অংশে লেখা শীঘ্রই প্রকাশিত হবে, ইনশাআল্লাহ।</p>
      ) : (
        <ol className={numbered ? "relative space-y-4 border-l-2 border-accent/40 pl-6" : "grid gap-4 sm:grid-cols-2"}>
          {rows.map((a, i) => (
            <li key={a.slug} className="relative">
              {numbered && (
                <span className="absolute -left-[37px] top-4 grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-white ring-4 ring-background">{toBnDigits(i + 1)}</span>
              )}
              <Link href={`/articles/${a.slug}`} className="surface group block h-full p-5 transition-shadow hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <h2 className="font-bold leading-snug group-hover:text-primary">{a.title}</h2>
                {a.excerpt && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>}
                <p className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {toBnDigits(a.reading_minutes ?? 1)} মিনিটে পড়ুন</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">পড়ুন <ArrowRight className="size-3.5" /></span>
                </p>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {after && <div className="mt-10">{after}</div>}
      <div className="mt-8"><EditorialNote /></div>
    </section>
  );
}
