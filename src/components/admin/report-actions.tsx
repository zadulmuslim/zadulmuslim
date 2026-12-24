"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, RotateCcw, StickyNote, Trash2, X } from "lucide-react";
import { useDialog } from "@/components/ui/dialogs";
import { updateReport } from "@/app/actions/reports";

export function ReportActions({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  const dialog = useDialog();
  const router = useRouter();
  const run = (op: "new" | "reviewing" | "resolved" | "dismissed" | "delete", note?: string) =>
    start(async () => {
      if (op === "delete" && !(await dialog.confirm({ title: "রিপোর্ট মুছবেন?", message: "রিপোর্টটি স্থায়ীভাবে মুছে যাবে।", tone: "danger", confirmText: "মুছে ফেলুন" }))) return;
      const res = await updateReport(id, op, note);
      if (res.error) await dialog.alert({ title: "সম্ভব হয়নি", message: res.error });
      router.refresh();
    });
  const addNote = async () => {
    const note = await dialog.prompt({ title: "নোট যোগ করুন", label: "কী করা হলো বা কেন", placeholder: "যেমন: হাদীস নম্বর ঠিক করা হয়েছে", confirmText: "সংরক্ষণ" });
    if (note) run(status === "new" ? "reviewing" : (status as "reviewing"), note);
  };
  const btn = "inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1 text-xs font-medium hover:border-primary disabled:opacity-50";
  return (
    <div className="flex flex-wrap gap-1.5">
      {status === "new" && <button disabled={pending} onClick={() => run("reviewing")} className={btn}><Eye className="size-3.5" />দেখছি</button>}
      {status !== "resolved" && <button disabled={pending} onClick={() => run("resolved")} className={`${btn} border-[#2f9e6b]/40 text-[#1f6b45]`}><Check className="size-3.5" />সমাধান হয়েছে</button>}
      {status !== "dismissed" && status !== "resolved" && <button disabled={pending} onClick={() => run("dismissed")} className={btn}><X className="size-3.5" />প্রযোজ্য নয়</button>}
      {(status === "resolved" || status === "dismissed") && <button disabled={pending} onClick={() => run("new")} className={btn}><RotateCcw className="size-3.5" />আবার খুলুন</button>}
      <button disabled={pending} onClick={addNote} className={btn}><StickyNote className="size-3.5" />নোট</button>
      <button disabled={pending} onClick={() => run("delete")} className={`${btn} border-destructive/40 text-destructive hover:border-destructive`}><Trash2 className="size-3.5" />মুছুন</button>
    </div>
  );
}
