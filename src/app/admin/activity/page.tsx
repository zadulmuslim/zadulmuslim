import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { BookMarked, FileText, Flag, History, Images, MessageCircleQuestion, MessagesSquare, PlayCircle, Tags, UserRound } from "lucide-react";
import { Pagination } from "@/components/admin/pagination";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "কার্যকলাপের লগ" };
const PAGE_SIZE = 50;

const ENTITIES = [
  { value: "all", label: "সব" },
  { value: "question", label: "প্রশ্নোত্তর" },
  { value: "article", label: "প্রবন্ধ" },
  { value: "media", label: "মিডিয়া" },
  { value: "category", label: "বিষয়" },
  { value: "user", label: "ব্যবহারকারী" },
  { value: "comment", label: "মন্তব্য" },
] as const;

const ICON: Record<string, typeof History> = { question: MessageCircleQuestion, article: FileText, media: Images, category: Tags, user: UserRound, comment: MessagesSquare, report: Flag, lecture: PlayCircle, book: BookMarked };

function timeBn(iso: string) {
  return new Date(iso).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export default async function ActivityLog({ searchParams }: { searchParams: Promise<{ entity?: string; page?: string }> }) {
  await requireAdmin("/admin/activity");
  const sp = await searchParams;
  const entity = ENTITIES.some((e) => e.value === sp.entity) ? sp.entity! : "all";
  const page = Math.max(1, Number(sp.page) || 1);

  const db = await getDb();
  let query = db
    .from("audit_log")
    .select("id, actor_name, action, entity_type, entity_id, summary, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (entity !== "all") query = query.eq("entity_type", entity);
  const { data, count } = await query;

  const linkFor = (type: string, id: string | null) =>
    !id ? null : type === "question" ? `/admin/questions/${id}` : type === "article" ? `/admin/articles/${id}` : null;

  return (
    <>
      <PageHeader title="কার্যকলাপ" count={count ?? 0} description="কে কখন কী প্রকাশ, সম্পাদনা বা মুছেছেন – শুধু অ্যাডমিনরা দেখতে পান।" />
      <AdminTabs active={entity} tabs={ENTITIES.map((e) => ({ value: e.value, label: e.label, href: `/admin/activity?entity=${e.value}` }))} />
      <ol className="surface divide-y overflow-hidden">
        {(data ?? []).map((row) => {
          const href = linkFor(row.entity_type, row.entity_id) ;
          return (
            <li key={row.id} className="flex items-start gap-3 px-4 py-3 text-sm">
              {(() => { const I = ICON[row.entity_type] ?? History; return <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e7f3fa] text-primary" aria-hidden><I className="size-4" /></span>; })()}
              <div className="min-w-0 flex-1">
                <p>
                  <span className="font-semibold">{row.actor_name ?? "অজানা"}</span>{" "}
                  {href && !row.action.endsWith("delete") ? (
                    <Link href={href} className="text-primary hover:underline">{row.summary}</Link>
                  ) : (
                    <span>{row.summary}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{timeBn(row.created_at)} · <code className="text-[11px]">{row.action}</code></p>
              </div>
            </li>
          );
        })}
        {!data?.length && <li className="px-5 py-12 text-center text-sm text-muted-foreground">এখনো কোনো কার্যকলাপ নেই।</li>}
      </ol>
      <Pagination page={page} pageCount={Math.ceil((count ?? 0) / PAGE_SIZE)} total={count ?? 0} pageSize={PAGE_SIZE} makeHref={(p) => `/admin/activity?entity=${entity}&page=${p}`} />
    </>
  );
}
