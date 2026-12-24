import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { PrefsForm } from "@/components/reading/prefs-form";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "কাস্টমাইজেশন", robots: { index: false } };

export default async function SettingsPage() {
  await requireUser("/account/settings");
  return (
    <section className="mx-auto max-w-3xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "আমার অ্যাকাউন্ট", href: "/account" }, { label: "কাস্টমাইজেশন" }]} />
      <header className="surface flex items-start gap-4 px-5 py-5 sm:px-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e7f3fa] text-primary"><SlidersHorizontal className="size-6" aria-hidden /></span>
        <div>
          <h1 className="text-[clamp(22px,5vw,28px)] font-bold text-[#0d3550]">কাস্টমাইজেশন</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">ফন্ট, লেখার আকার, কণ্ঠ, গতি ও কারী নিজের মতো ঠিক করুন। এখানে যা বাছবেন, লগইন করা অবস্থায় সাইটের সবখানে, সব ডিভাইসে সেটাই দেখাবে।</p>
        </div>
      </header>
      <div className="surface mt-4 px-5 py-6 sm:px-6"><PrefsForm full /></div>
      <p className="mt-3 text-center text-[13px] text-muted-foreground">পরিবর্তন সঙ্গে সঙ্গে সংরক্ষিত হয়।</p>
    </section>
  );
}
