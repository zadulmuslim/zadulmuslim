import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { siteConfig } from "@/config/site";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminFooter } from "@/components/admin/admin-footer";
import { roleAtLeast, ROLE_LABEL_BN } from "@/lib/storage/categories";

/** Comments with at least one open report (comment tables are server-only). */
async function reportedCommentCount(): Promise<number> {
  if (!true) return 0;
  const { data } = await (await getDb()).from("comment_reports").select("comment_id").limit(2000);
  return new Set((data ?? []).map((r) => r.comment_id)).size;
}

/** Unread contact-page messages. */
async function newMessageCount(): Promise<number> {
  if (!true) return 0;
  const { count } = await (await getDb()).from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

/** Reader reports nobody has looked at yet. */
async function newReportCount(): Promise<number> {
  try {
    const r = await (await getDb()).d1.prepare("SELECT COUNT(*) AS n FROM content_reports WHERE status = 'new'").first<{ n: number }>();
    return r?.n ?? 0;
  } catch { return 0; }
}

export const metadata: Metadata = {
  title: { default: "অ্যাডমিন প্যানেল", template: `%s · অ্যাডমিন | ${siteConfig.nameBn}` },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff("/admin");
  const db = await getDb();
  const [{ count }, { data: profile }, reported, newMessages, newReports] = await Promise.all([
    db.from("questions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("profiles").select("avatar:avatar_media_id(public_url)").eq("id", user.id).maybeSingle(),
    reportedCommentCount(),
    newMessageCount(),
    newReportCount(),
  ]);
  const avatar = (profile as { avatar: { public_url: string | null } | null } | null)?.avatar?.public_url ?? null;
  const isAdmin = roleAtLeast(user.role, "admin");
  const viewer = {
    name: user.displayName ?? user.email?.split("@")[0] ?? "স্টাফ",
    email: user.email,
    roleLabel: ROLE_LABEL_BN[user.role],
    avatarUrl: avatar,
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex h-14 items-center border-b px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/app-icon.svg" alt="" width={32} height={32} className="size-8" />
            <span className="leading-tight">
              <span className="block text-[15px] font-bold">{siteConfig.nameBn}</span>
              <span className="block text-[11.5px] text-muted-foreground">অ্যাডমিন প্যানেল</span>
            </span>
          </Link>
        </div>
        <nav aria-label="অ্যাডমিন মেনু" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <AdminNav isAdmin={isAdmin} pendingCount={count ?? 0} newMessages={newMessages} newReports={newReports} />
        </nav>
        <div className="border-t px-5 py-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-primary">
            <ExternalLink className="size-3.5" /> পাবলিক সাইট দেখুন
          </Link>
        </div>
      </aside>
      <div className="flex min-h-screen min-w-0 flex-col">
        <AdminHeader viewer={viewer} isAdmin={isAdmin} pendingCount={count ?? 0} newMessages={newMessages} newReports={newReports} />
        <main id="main" className="flex min-w-0 flex-1 flex-col px-3 py-4 sm:px-5 md:px-8 md:py-6">
          <div className="mx-auto w-full max-w-6xl flex-1">{children}</div>
          <AdminFooter viewer={viewer} pendingQuestions={count ?? 0} reportedComments={reported} newMessages={newMessages} />
        </main>
      </div>
    </div>
  );
}
