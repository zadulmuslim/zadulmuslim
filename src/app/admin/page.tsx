import Link from "next/link";
import { ArrowRight, FilePlus2, FileText, Flag, Images, Inbox, MessageCircleQuestion, MessageSquarePlus, PenLine, Upload, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { formatBnDate } from "@/lib/format";
import { toBnDigits } from "@/lib/utils";
import { emailConfigured } from "@/lib/email";

export default async function AdminDashboard() {
  const user = await getSessionUser();
  const db = await getDb();
  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);

  const isAdmin = !!user && ["admin", "super_admin"].includes(user.role);
  const [pending, answered, published, drafts, media, members, recent, activity, reportsRow, newMsgs] = await Promise.all([
    count(db.from("questions").select("id", { count: "exact", head: true }).eq("status", "pending")),
    count(db.from("questions").select("id", { count: "exact", head: true }).eq("status", "answered")),
    count(db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published")),
    count(db.from("articles").select("id", { count: "exact", head: true }).eq("status", "draft")),
    count(db.from("media").select("id", { count: "exact", head: true }).eq("status", "ready")),
    count(db.from("profiles").select("id", { count: "exact", head: true })),
    db.from("questions").select("id, title, status, created_at").in("status", ["pending", "in_review"]).order("created_at", { ascending: true }).limit(6),
    isAdmin
      ? db.from("audit_log").select("id, actor_name, summary, created_at").order("created_at", { ascending: false }).limit(6)
      : Promise.resolve({ data: [] as { id: number; actor_name: string | null; summary: string | null; created_at: string }[] }),
    db.d1.prepare("SELECT COUNT(*) AS n FROM content_reports WHERE status = 'new'").first<{ n: number }>().catch(() => null),
    count(db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new")),
  ]);
  const newReports = reportsRow?.n ?? 0;

  const stats = [
    { label: "প্রকাশিত প্রশ্নোত্তর", value: answered, href: "/admin/questions?status=answered", icon: MessageCircleQuestion, tone: "bg-[#e7f3fa] text-primary" },
    { label: "প্রকাশিত প্রবন্ধ", value: published, href: "/admin/articles?status=published", icon: FileText, tone: "bg-[#e6f4ec] text-[#1f6b45]" },
    { label: "খসড়া প্রবন্ধ", value: drafts, href: "/admin/articles?status=draft", icon: PenLine, tone: "bg-[#fbf3e2] text-[#7a520f]" },
    { label: "মিডিয়া ফাইল", value: media, href: "/admin/media", icon: Images, tone: "bg-[#f1ecfb] text-[#6b46c1]" },
    { label: "নিবন্ধিত ব্যবহারকারী", value: members, href: isAdmin ? "/admin/users" : undefined, icon: Users, tone: "bg-[#eef1f3] text-[#4a5a65]" },
  ];
  const tasks = [
    { label: "উত্তরের অপেক্ষায় প্রশ্ন", value: pending, href: "/admin/questions?status=pending", icon: MessageCircleQuestion },
    { label: "নতুন রিপোর্ট", value: newReports, href: "/admin/reports?f=new", icon: Flag },
    { label: "নতুন বার্তা", value: newMsgs, href: "/admin/messages?f=new", icon: Inbox },
  ];

  return (
    <>
      <PageHeader
        title={`আসসালামু আলাইকুম, ${user?.displayName ?? ""}`}
        description="আজকের কাজ, নতুন অনুরোধ আর সাইটের অবস্থা এক জায়গায়।"
        actions={
          <>
            <Button asChild size="sm"><Link href="/admin/questions/new"><MessageSquarePlus />নতুন প্রশ্নোত্তর</Link></Button>
            <Button asChild size="sm" variant="outline"><Link href="/admin/articles/new"><FilePlus2 />নতুন প্রবন্ধ</Link></Button>
            <Button asChild size="sm" variant="outline"><Link href="/admin/media"><Upload />আপলোড</Link></Button>
          </>
        }
      />

      {isAdmin && !emailConfigured() && (
        <p role="alert" className="mb-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>ইমেইল সেবা চালু নেই।</strong> ইমেইল সেবা চালু না হওয়া পর্যন্ত স্টাফদের দুই-ধাপ লগইন যাচাই ও পাঠকদের ইমেইল নোটিফিকেশন বন্ধ থাকবে।
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {tasks.map(({ label, value, href, icon: Icon }) => (
          <Link key={label} href={href} className={`surface flex items-center gap-3 p-4 transition hover:border-primary/40 ${value ? "border-l-4 border-l-[#c0392b]" : ""}`}>
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${value ? "bg-[#fdf0ef] text-[#c0392b]" : "bg-[#e6f4ec] text-[#1f6b45]"}`}><Icon className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted-foreground">{label}</span>
              <span className="block text-[20px] font-bold leading-tight text-[#0d3550]">{value ? toBnDigits(value) : "নেই"}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-7 text-[15px] font-bold text-[#0d3550]">এক নজরে</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(({ label, value, href, icon: Icon, tone }) => {
          const body = (
            <>
              <span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon className="size-[18px]" /></span>
              <p className="mt-3 text-[24px] font-bold leading-none text-[#0d3550]">{toBnDigits(value)}</p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">{label}</p>
            </>
          );
          return href ? <Link key={label} href={href} className="surface p-4 transition hover:border-primary/40">{body}</Link> : <div key={label} className="surface p-4">{body}</div>;
        })}
      </div>

      <section className="surface mt-7 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-3"><h2 className="text-[15px] font-bold text-[#0d3550]">উত্তরের অপেক্ষায়</h2><Link href="/admin/questions?status=pending" className="text-[13px] font-semibold text-primary hover:underline">সব দেখুন</Link></div>
        {recent.data?.length ? (
          <ul className="divide-y">
            {recent.data.map((q) => (
              <li key={q.id}>
                <Link href={`/admin/questions/${q.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-secondary/50">
                  <span className="min-w-0 truncate">{q.title}</span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    {formatBnDate(q.created_at)} <StatusBadge status={q.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">আলহামদুলিল্লাহ, কোনো প্রশ্ন অপেক্ষমাণ নেই।</p>
        )}
      </section>
      {isAdmin && (
        <section className="surface mt-5 overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-[15px] font-bold text-[#0d3550]">সাম্প্রতিক কার্যকলাপ</h2>
            <Link href="/admin/activity" className="text-[13px] font-semibold text-primary hover:underline">সব দেখুন</Link>
          </div>
          {activity.data?.length ? (
            <ul className="divide-y text-sm">
              {activity.data.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="min-w-0 truncate"><span className="font-medium">{a.actor_name}</span> · {a.summary}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatBnDate(a.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-center text-sm text-muted-foreground">এখনো কোনো কার্যকলাপ নেই।</p>
          )}
        </section>
      )}
    </>
  );
}
