import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { GuideBlock } from "@/components/guide/guide-blocks";
import { DoneTick, MarkDone, ProgressBar } from "@/components/guide/guide-progress";
import { chapterIndex, type Guide } from "@/lib/guide";
import { cn, toBnDigits } from "@/lib/utils";

export function GuideIndex({ guide, children }: { guide: Guide; children?: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: guide.short }]} />
      <header className="surface overflow-hidden px-5 pb-6 text-center sm:px-8">
        <div className="cover-band -mx-8 mb-5 h-12" aria-hidden />
        <p lang="ar" dir="rtl" className="font-arabic text-2xl text-[#b07d22]">{guide.ar}</p>
        <h1 className="mt-2 text-[clamp(26px,5vw,34px)] font-bold text-[#0d3550]">{guide.title}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{guide.intro}</p>
        <ProgressBar storageKey={guide.storageKey} total={guide.chapters.length} />
      </header>
      {children}
      <ol className="mt-5 grid gap-3 sm:grid-cols-2">
        {guide.chapters.map((c, i) => (
          <li key={c.slug}>
            <Link href={`${guide.base}/${c.slug}`} className="surface flex h-full items-start gap-3.5 p-4 transition-shadow hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#eaf3f8] text-[22px]" aria-hidden>{c.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#b07d22]">অধ্যায় {toBnDigits(i + 1)}</span>
                  <DoneTick storageKey={guide.storageKey} slug={c.slug} />
                </span>
                <span className="mt-0.5 block text-[17px] font-bold leading-snug text-[#0d3550]">{c.title}</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted-foreground">{c.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GuideChapterView({ guide, slug }: { guide: Guide; slug: string }) {
  const { i, chapter, prev, next } = chapterIndex(guide, slug);
  if (!chapter) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: guide.short, href: guide.base }, { label: chapter.title }]} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="অধ্যায়সমূহ" className="surface sticky top-[calc(var(--nav-h)+16px)] max-h-[calc(100vh-var(--nav-h)-32px)] overflow-y-auto p-2">
            <p className="px-3 pb-1 pt-2 text-[13px] font-semibold text-muted-foreground">অধ্যায়সমূহ</p>
            {guide.chapters.map((c, j) => (
              <Link key={c.slug} href={`${guide.base}/${c.slug}`} aria-current={c.slug === slug ? "page" : undefined} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-[15px]", c.slug === slug ? "bg-primary font-semibold text-white" : "text-[#0d3550] hover:bg-[#f0f4f7]")}>
                <span className="w-5 shrink-0 text-[13px] opacity-70">{toBnDigits(j + 1)}</span>
                <span className="min-w-0 flex-1">{c.title}</span>
                {c.slug !== slug && <DoneTick storageKey={guide.storageKey} slug={c.slug} />}
              </Link>
            ))}
          </nav>
        </aside>
        <article className="min-w-0">
          <header className="surface px-5 py-5 sm:px-6">
            <p className="text-sm font-semibold text-[#b07d22]">অধ্যায় {toBnDigits(i + 1)} / {toBnDigits(guide.chapters.length)}</p>
            <h1 className="mt-1 text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">{chapter.title}</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">{chapter.summary}</p>
            {chapter.sections.length > 1 && (
              <nav aria-label="এই অধ্যায়ে" className="mt-4 flex flex-wrap gap-2">
                {chapter.sections.map((s) => (
                  <a key={s.id} href={`#${s.id}`} className="rounded-full border bg-card px-3 py-1 text-[14px] text-[#0d3550] hover:border-primary">{s.title}</a>
                ))}
              </nav>
            )}
          </header>
          <div className="mt-5 space-y-8">
            {chapter.sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-[calc(var(--nav-h)+16px)]">
                <h2 id={`${s.id}-h`} className="mb-3 border-l-4 border-[#e6b740] pl-3 text-[21px] font-bold text-[#0d3550]">{s.title}</h2>
                <div className="space-y-4">{s.blocks.map((b, k) => <GuideBlock key={k} block={b} />)}</div>
              </section>
            ))}
          </div>
          <div className="mt-8 flex justify-center"><MarkDone storageKey={guide.storageKey} slug={chapter.slug} /></div>
          <nav aria-label="অধ্যায় পরিবর্তন" className="mt-6 grid grid-cols-2 gap-3">
            {prev ? (
              <Link href={`${guide.base}/${prev.slug}`} className="surface flex items-center gap-2 p-3 text-[15px] hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <ChevronLeft className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0"><span className="block text-[12px] text-muted-foreground">আগের অধ্যায়</span><span className="block truncate font-semibold text-[#0d3550]">{prev.title}</span></span>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`${guide.base}/${next.slug}`} className="surface flex items-center justify-end gap-2 p-3 text-right text-[15px] hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <span className="min-w-0"><span className="block text-[12px] text-muted-foreground">পরের অধ্যায়</span><span className="block truncate font-semibold text-[#0d3550]">{next.title}</span></span>
                <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden />
              </Link>
            ) : <span />}
          </nav>
        </article>
      </div>
    </section>
  );
}
