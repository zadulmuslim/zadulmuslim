import { toBnDigits } from "@/lib/utils";

/** Admin page head: title (with an optional count), one-line purpose and the page's main actions. */
export function PageHeader({ title, description, actions, count }: { title: string; description?: string; actions?: React.ReactNode; count?: number }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-[21px] font-bold leading-tight text-[#0d3550] sm:text-[23px]">
          {title}
          {count !== undefined && <span className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-[13px] font-semibold text-primary">{toBnDigits(count)}</span>}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-[13.5px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
