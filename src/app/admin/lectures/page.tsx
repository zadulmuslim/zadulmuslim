import type { Metadata } from "next";
import Link from "next/link";
import { PlayCircle, Plus } from "lucide-react";
import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { RowMenu } from "@/components/admin/row-menu";
import { EmptyState } from "@/components/admin/admin-tabs";
import { StatusBadge } from "@/components/admin/status-badge";
import { deleteLecture } from "@/app/actions/admin/library";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { formatBnDate } from "@/lib/format";

export const metadata: Metadata = { title: "অডিও-ভিডিও" };
const KIND = { video: "ভিডিও", audio: "অডিও", nasheed: "হামদ-নাত" } as const;

export default async function AdminLectures({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const db = await getDb();
  const { data } = await db.from("lectures").select("id, title, slug, speaker, kind, status, updated_at").order("updated_at", { ascending: false }).limit(200);
  return (
    <>
      <PageHeader title="অডিও-ভিডিও" count={data?.length ?? 0} description="YouTube লিংক বা অডিও-ভিডিও ফাইল দিয়ে বয়ান যোগ করুন।" actions={<Button asChild size="sm"><Link href="/admin/lectures/new"><Plus />নতুন অডিও-ভিডিও</Link></Button>} />
      {deleted && <FormMessage state={{ ok: true, message: "অডিও-ভিডিওটি মুছে ফেলা হয়েছে।" }} className="mb-4" />}
      {data?.length ? (
        <ul className="surface divide-y overflow-visible">
          {data.map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#f9fbfc]">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/lectures/${l.id}`} className="block truncate text-[14.5px] font-semibold text-[#0d3550] hover:text-primary">{l.title}</Link>
                <p className="truncate text-[12.5px] text-muted-foreground">{KIND[l.kind]}{l.speaker ? ` · ${l.speaker}` : ""} · {formatBnDate(l.updated_at)}</p>
              </div>
              <span className="hidden sm:inline-flex"><StatusBadge status={l.status} /></span>
              <RowMenu id={l.id} editHref={`/admin/lectures/${l.id}`} viewHref={l.status === "published" ? `/lectures/${l.slug}` : null} deleteAction={deleteLecture} confirmTitle="এই অডিও-ভিডিওটি মুছে ফেলবেন?" confirmText={`“${l.title}” স্থায়ীভাবে মুছে যাবে।`} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={PlayCircle} title="এখনো কোনো অডিও-ভিডিও নেই" text="YouTube লিংক বা অডিও-ভিডিও ফাইল দিয়ে প্রথম বয়ানটি যোগ করুন।" action={<Button asChild size="sm"><Link href="/admin/lectures/new"><Plus />নতুন অডিও-ভিডিও</Link></Button>} />
      )}
    </>
  );
}
