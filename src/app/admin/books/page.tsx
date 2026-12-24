import type { Metadata } from "next";
import Link from "next/link";
import { BookMarked, Plus } from "lucide-react";
import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { RowMenu } from "@/components/admin/row-menu";
import { EmptyState } from "@/components/admin/admin-tabs";
import { StatusBadge } from "@/components/admin/status-badge";
import { deleteBook } from "@/app/actions/admin/library";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { formatBnDate } from "@/lib/format";

export const metadata: Metadata = { title: "লাইব্রেরি" };

export default async function AdminBooks({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const db = await getDb();
  const { data } = await db.from("books").select("id, title, slug, author_name, subject, status, updated_at").order("updated_at", { ascending: false }).limit(300);
  return (
    <>
      <PageHeader title="লাইব্রেরি" count={data?.length ?? 0} description="বই যোগ করুন – প্রচ্ছদ ও PDF ফাইলসহ।" actions={<Button asChild size="sm"><Link href="/admin/books/new"><Plus />নতুন বই</Link></Button>} />
      {deleted && <FormMessage state={{ ok: true, message: "বইটি মুছে ফেলা হয়েছে।" }} className="mb-4" />}
      {data?.length ? (
        <ul className="surface divide-y overflow-visible">
          {data.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#f9fbfc]">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/books/${b.id}`} className="block truncate text-[14.5px] font-semibold text-[#0d3550] hover:text-primary">{b.title}</Link>
                <p className="truncate text-[12.5px] text-muted-foreground">{[b.author_name, b.subject].filter(Boolean).join(" · ") || "–"} · {formatBnDate(b.updated_at)}</p>
              </div>
              <span className="hidden sm:inline-flex"><StatusBadge status={b.status} /></span>
              <RowMenu id={b.id} editHref={`/admin/books/${b.id}`} viewHref={b.status === "published" ? `/library/${b.slug}` : null} deleteAction={deleteBook} confirmTitle="এই বইটি মুছে ফেলবেন?" confirmText={`“${b.title}” স্থায়ীভাবে মুছে যাবে।`} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={BookMarked} title="লাইব্রেরিতে এখনো কোনো বই নেই" text="প্রচ্ছদ ও PDF ফাইলসহ প্রথম বইটি যোগ করুন।" action={<Button asChild size="sm"><Link href="/admin/books/new"><Plus />নতুন বই</Link></Button>} />
      )}
    </>
  );
}
