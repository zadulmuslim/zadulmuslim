import type { Metadata } from "next";
import Link from "next/link";
import { Images, FileAudio, FileText, FileVideo } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { CATEGORY_RULES, MEDIA_CATEGORIES, roleAtLeast, isMediaCategory } from "@/lib/storage/categories";
import { PageHeader } from "@/components/admin/page-header";
import { AdminTabs, EmptyState } from "@/components/admin/admin-tabs";
import { Pagination } from "@/components/admin/pagination";
import { MediaUploader } from "@/components/admin/media-uploader";
import { MediaActions } from "@/components/admin/media-actions";
import { formatBnDate, formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "মিডিয়া" };
const PAGE_SIZE = 24;

export default async function AdminMedia({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const sp = await searchParams;
  const category = isMediaCategory(sp.category) ? sp.category : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const user = await getSessionUser();
  const uploadable = MEDIA_CATEGORIES.filter((c) => roleAtLeast(user?.role, CATEGORY_RULES[c].minRole));

  const db = await getDb();
  let query = db
    .from("media")
    .select("id, category, visibility, public_url, mime_type, size_bytes, original_filename, created_at", { count: "exact" })
    .eq("status", "ready")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (category) query = query.eq("category", category);
  const { data, count } = await query;

  return (
    <>
      <PageHeader title="মিডিয়া" count={count ?? 0} description="সাইটে ব্যবহৃত ছবি ও ফাইলসমূহ এক জায়গায় দেখুন ও পরিচালনা করুন।" />
      <MediaUploader categories={uploadable} />

      <AdminTabs active={category || "all"} className="mt-5" tabs={[{ value: "all", label: "সব", href: "/admin/media" }, ...MEDIA_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_RULES[c].labelBn, href: `/admin/media?category=${c}` }))]} />
      {data?.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((m) => {
            const url = m.public_url ?? `/api/media/${m.id}/download?inline=1`;
            const Icon = m.mime_type.startsWith("audio/") ? FileAudio : m.mime_type.startsWith("video/") ? FileVideo : FileText;
            return (
              <li key={m.id} className="surface overflow-hidden">
                <a href={url} target="_blank" rel="noreferrer" className="block aspect-video bg-secondary/50">
                  {m.mime_type.startsWith("image/") && m.public_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.public_url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center"><Icon className="size-10 text-primary/60" /></span>
                  )}
                </a>
                <div className="flex items-start gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-[#0d3550]" title={m.original_filename}>{m.original_filename}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {CATEGORY_RULES[m.category as keyof typeof CATEGORY_RULES]?.labelBn ?? m.category} · {formatBytes(m.size_bytes)} · {formatBnDate(m.created_at)}
                      {m.visibility !== "public" && " · সংরক্ষিত"}
                    </p>
                  </div>
                  <MediaActions id={m.id} url={url} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={Images} title="কোনো ফাইল নেই" text="উপরের আপলোড বাটন দিয়ে ছবি বা ফাইল যোগ করুন।" />
      )}
      <Pagination page={page} pageCount={Math.ceil((count ?? 0) / PAGE_SIZE)} total={count ?? 0} pageSize={PAGE_SIZE} makeHref={(p) => `/admin/media?${category ? `category=${category}&` : ""}page=${p}`} />
    </>
  );
}
