import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTabs } from "./admin-tabs";

/** Status tabs + category select + search box, all as plain GET links/forms. */
export function ListFilters({
  basePath,
  tabs,
  status,
  q,
  category,
  categories,
  counts,
}: {
  basePath: string;
  tabs: readonly { value: string; label: string }[];
  status: string;
  q: string;
  category: string;
  categories: { id: string; name_bn: string }[];
  counts?: Record<string, number>;
}) {
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ status, q, category, ...patch }).forEach(([k, v]) => v && p.set(k, v));
    return `${basePath}?${p}`;
  };
  return (
    <div className="mb-4">
      <AdminTabs active={status} tabs={tabs.map((t) => ({ value: t.value, label: t.label, href: href({ status: t.value }), count: counts?.[t.value] }))} className="mb-3" />
      <form action={basePath} className="flex items-center gap-2">
        <input type="hidden" name="status" value={status} />
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} placeholder="শিরোনামে খুঁজুন…" className="h-10 w-full rounded-lg border border-[#cfd8de] bg-white pl-9 pr-3 text-sm focus:border-primary focus:outline-none" />
        </div>
        <select name="category" defaultValue={category} className="h-10 w-32 shrink-0 rounded-lg border border-[#cfd8de] bg-white px-2.5 text-sm sm:w-44" aria-label="বিষয় অনুযায়ী ফিল্টার">
          <option value="">সব বিষয়</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
        </select>
        <button type="submit" aria-label="খুঁজুন" className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white hover:bg-[#094e72]"><Search className="size-4" /></button>
      </form>
      {(q || category) && <Link href={href({ q: undefined, category: undefined })} className="mt-2 inline-block text-[13px] font-semibold text-primary hover:underline">ফিল্টার মুছুন</Link>}
    </div>
  );
}
