import type { Metadata } from "next";
import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { assignableRoles, canManageUser } from "@/lib/auth/permissions";
import { ROLE_LABEL_BN, type UserRole } from "@/lib/storage/categories";
import { PageHeader } from "@/components/admin/page-header";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { UserRowActions } from "@/components/admin/user-row-actions";
import { FormMessage } from "@/components/ui/form-message";
import { formatBnDate } from "@/lib/format";
import { cn, toBnDigits } from "@/lib/utils";

export const metadata: Metadata = { title: "ব্যবহারকারী" };

const ROLE_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "সবাই" },
  { value: "staff", label: "টিম (সম্পাদক+)" },
  { value: "member", label: "সদস্য" },
];

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requireAdmin("/admin/users");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 100);
  const roleFilter = ROLE_FILTERS.some((r) => r.value === sp.role) ? sp.role! : "all";

  if (!true) {
    return (
      <>
        <PageHeader title="ব্যবহারকারী ও ভূমিকা" />
        <FormMessage state={{ ok: false, message: "ব্যবহারকারীর তালিকা এই মুহূর্তে দেখানো যাচ্ছে না। সার্ভার কনফিগারেশন পরীক্ষা করুন।" }} />
      </>
    );
  }

  const admin = (await getDb());
  // Small sites: load up to 1,000 accounts and filter here.
  const { data: list } = await admin.from("users").select("id, email, created_at, last_sign_in_at, email_verified_at").order("created_at", { ascending: false }).limit(1000);
  const users = (list ?? []).map((u) => ({ ...u, email_confirmed_at: u.email_verified_at }));
  const { data: profiles } = await admin.from("profiles").select("id, display_name, role").in("id", users.map((u) => u.id));
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));

  const rows = users
    .map((u) => ({ ...u, profile: byId.get(u.id), role: (byId.get(u.id)?.role ?? "member") as UserRole }))
    .filter((u) => !q || u.email?.toLowerCase().includes(q) || u.profile?.display_name?.toLowerCase().includes(q))
    .filter((u) => roleFilter === "all" || (roleFilter === "member" ? u.role === "member" : u.role !== "member"))
    .sort((a, b) => (a.role === b.role ? b.created_at.localeCompare(a.created_at) : ["super_admin", "admin", "editor", "member"].indexOf(a.role) - ["super_admin", "admin", "editor", "member"].indexOf(b.role)));

  const assignable = assignableRoles(me.role);
  const teamless = users.filter((u) => (byId.get(u.id)?.role ?? "member") === "member").length;

  return (
    <>
      <PageHeader title="ব্যবহারকারী" count={users.length} description={me.role === "super_admin" ? "ভূমিকা দিন, অ্যাডমিন নিয়োগ ও অপসারণ করুন।" : "সম্পাদক নিয়োগ ও সদস্য মুছতে পারেন; অ্যাডমিন বানাতে পারেন কেবল সুপার অ্যাডমিন।"} />
      <AdminTabs active={roleFilter} className="mb-3" tabs={ROLE_FILTERS.map((r) => ({ value: r.value, label: r.label, href: `/admin/users?role=${r.value}${q ? `&q=${encodeURIComponent(q)}` : ""}`, count: r.value === "all" ? users.length : r.value === "member" ? teamless : users.length - teamless }))} />
      <form className="relative mb-4" action="/admin/users">
        <input type="hidden" name="role" value={roleFilter} />
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input name="q" defaultValue={q} placeholder="নাম বা ইমেইল দিয়ে খুঁজুন…" className="h-10 w-full rounded-lg border border-[#cfd8de] bg-white pl-9 pr-3 text-sm focus:border-primary focus:outline-none sm:max-w-sm" />
      </form>

      <ul className="surface divide-y overflow-visible">
        {rows.map((u) => {
          const name = u.profile?.display_name ?? u.email ?? "–";
          const manageable = canManageUser(me, { id: u.id, role: u.role });
          return (
            <li key={u.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-bold", u.role === "member" ? "bg-[#eef1f3] text-[#4a5a65]" : "bg-primary text-white")}>{name.trim().charAt(0).toUpperCase()}</span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] font-semibold text-[#0d3550]">
                    <span className="truncate">{name}</span>
                    {u.id === me.id && <span className="rounded bg-[#eef1f3] px-1.5 text-[11px] font-semibold text-[#4a5a65]">আপনি</span>}
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-px text-[11px] font-semibold", u.role === "super_admin" ? "bg-[#fbf3e2] text-[#7a520f]" : u.role === "member" ? "bg-[#eef1f3] text-[#4a5a65]" : "bg-[#e7f3fa] text-primary")}>
                      {u.role === "super_admin" && <ShieldCheck className="size-3" />}{ROLE_LABEL_BN[u.role]}
                    </span>
                  </p>
                  <p className="truncate text-[12.5px] text-muted-foreground" dir="auto">{u.email}{!u.email_confirmed_at && " · যাচাই হয়নি"}</p>
                  <p className="text-[12px] text-muted-foreground">যোগদান {formatBnDate(u.created_at)}{u.last_sign_in_at && ` · শেষ লগইন ${formatBnDate(u.last_sign_in_at)}`}</p>
                </div>
              </div>
              {manageable && (
                <UserRowActions id={u.id} name={name} role={u.role} assignable={assignable.includes(u.role) ? assignable : [u.role, ...assignable]} manageable={manageable} />
              )}
            </li>
          );
        })}
        {rows.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted-foreground">কাউকে পাওয়া যায়নি।</li>}
      </ul>
      <p className="mt-4 text-[12.5px] text-muted-foreground">নিরাপত্তার কারণে সুপার অ্যাডমিন নিয়োগ কেবল ডাটাবেস থেকে সরাসরি করা যায়।</p>
    </>
  );
}
