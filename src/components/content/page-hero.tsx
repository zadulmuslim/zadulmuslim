import { Breadcrumbs } from "./breadcrumbs";

/** Page head in the profile style: a thin cover band over a white title card. */
export function PageHero({ title, subtitle, crumb, children }: { title: string; subtitle?: string; crumb: string; children?: React.ReactNode }) {
  return (
    <div className="edge-mobile mx-auto max-w-6xl px-0 pt-0 sm:px-4 sm:pt-4 md:pt-6">
      <div className="surface overflow-hidden">
        <div className="cover-band h-16 md:h-20" aria-hidden />
        <div className="px-5 pb-5 pt-4 md:px-6">
          <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: crumb }]} />
          <h1 className="mt-2 text-2xl font-bold leading-tight md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground md:text-base">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
