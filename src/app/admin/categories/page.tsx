import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { CategoryRow, NewCategory } from "@/components/admin/category-row";
import { AdminTabs, EmptyState } from "@/components/admin/admin-tabs";
import { Tags } from "lucide-react";

export const metadata: Metadata = { title: "বিষয় ব্যবস্থাপনা" };

export default async function AdminCategories({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = (await searchParams).type === "article" ? "article" : "question";
  const db = await getDb();

  // Post counts come from a separate query: the questions table has column-level
  // grants (asker details are hidden), which breaks PostgREST's embedded count.
  const [cats, posts] = await Promise.all([
    type === "article"
      ? db.from("article_categories").select("id, name_bn, slug, description_bn, sort_order").order("sort_order")
      : db.from("question_categories").select("id, name_bn, slug, sort_order").order("sort_order"),
    type === "article"
      ? db.from("articles").select("category_id")
      : db.from("questions").select("category_id"),
  ]);
  const counts = new Map<string, number>();
  for (const p of (posts.data ?? []) as { category_id: string | null }[]) {
    if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  }
  const rows = (cats.data ?? []) as { id: string; name_bn: string; slug: string; sort_order: number; description_bn?: string | null }[];
  if (cats.error) console.error("[admin/categories]", cats.error.message);

  return (
    <>
      <PageHeader title="বিষয়" count={rows.length} description="প্রশ্নোত্তর ও প্রবন্ধের বিষয় সাজান। ক্রম অনুযায়ী সাইটে দেখায়।" />
      <AdminTabs active={type} tabs={[{ value: "question", label: "প্রশ্নোত্তরের বিষয়", href: "/admin/categories?type=question" }, { value: "article", label: "প্রবন্ধের বিষয়", href: "/admin/categories?type=article" }]} />
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2"><NewCategory key={type} type={type} /></div>
      {cats.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">বিষয়ের তালিকা লোড করা যায়নি। পেজটি আবার লোড করুন।</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={Tags} title="এখনো কোনো বিষয় নেই" text="উপরের “নতুন বিষয়” চেপে প্রথম বিষয়টি যোগ করুন।" />
      ) : (
        <ul className="surface divide-y overflow-visible">
          {rows.map((r) => <CategoryRow key={r.id} type={type} values={{ ...r, description_bn: r.description_bn ?? null, count: counts.get(r.id) ?? 0 }} />)}
        </ul>
      )}
    </>
  );
}
