import { Logo } from "@/components/layout/logo";
import { siteConfig } from "@/config/site";

/** Auth page frame: brand mark, title and subtitle above a single white form card. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-8 md:py-12">
      <div className="flex flex-col items-center text-center">
        <Logo wordmark="always" tagline />
        <h1 className="mt-5 text-[26px] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="surface mt-6 p-5 sm:p-7">
        {children}
        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
      <p className="sr-only">{siteConfig.nameBn}</p>
    </section>
  );
}
