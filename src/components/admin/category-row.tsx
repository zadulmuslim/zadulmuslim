"use client";
import { useActionState, useEffect, useState } from "react";
import { Hash, Pencil, X } from "lucide-react";
import { saveCategory, deleteCategory } from "@/app/actions/admin/categories";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { RowMenu } from "./row-menu";
import { toBnDigits } from "@/lib/utils";

export interface CategoryValues {
  id?: string;
  name_bn: string;
  slug: string;
  description_bn?: string | null;
  sort_order: number;
  count?: number;
}

/** The add / edit form for one category. */
export function CategoryForm({ type, values, onDone }: { type: "question" | "article"; values?: CategoryValues; onDone?: () => void }) {
  const [state, action] = useActionState(saveCategory, null);
  const isNew = !values?.id;
  useEffect(() => { if (state?.ok) onDone?.(); }, [state, onDone]);
  const lbl = "block text-[12.5px] font-semibold text-[#4a5a65]";
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1.4fr_1fr_90px]">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={values?.id ?? ""} />
      <label className={lbl}>নাম<Input name="name_bn" defaultValue={values?.name_bn} required autoFocus className="mt-1 h-10 rounded-lg text-sm" placeholder="যেমন: যাকাত" /></label>
      <label className={lbl}>স্লাগ (URL)<Input name="slug" defaultValue={values?.slug} className="mt-1 h-10 rounded-lg font-mono text-sm" placeholder="zakat" dir="ltr" /></label>
      <label className={lbl}>ক্রম<Input name="sort_order" type="number" min={0} defaultValue={values?.sort_order ?? 0} className="mt-1 h-10 rounded-lg text-sm" /></label>
      {type === "article" && <label className={`${lbl} sm:col-span-3`}>সংক্ষিপ্ত বিবরণ<Input name="description_bn" defaultValue={values?.description_bn ?? ""} className="mt-1 h-10 rounded-lg text-sm" placeholder="বিষয়টি সম্পর্কে এক লাইনে" /></label>}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <SubmitButton size="sm" pendingText="সংরক্ষণ হচ্ছে…">{isNew ? "বিষয় যোগ করুন" : "পরিবর্তন সংরক্ষণ"}</SubmitButton>
        {onDone && <button type="button" onClick={onDone} className="h-9 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted">বাতিল</button>}
        {state?.message && <span className={`text-[13px] ${state.ok ? "text-[#1f6b45]" : "text-destructive"}`}>{state.message}</span>}
      </div>
    </form>
  );
}

/** One category as a compact row; "সম্পাদনা" opens the form in place. */
export function CategoryRow({ type, values }: { type: "question" | "article"; values: CategoryValues }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <li className="bg-[#f7f9fb] px-4 py-4"><CategoryForm type={type} values={values} onDone={() => setEditing(false)} /></li>;
  return (
    <li className="flex items-center gap-3 px-4 py-3 hover:bg-[#f9fbfc]">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7f3fa] text-[13px] font-bold text-primary">{toBnDigits(values.sort_order)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14.5px] font-semibold text-[#0d3550]">{values.name_bn}</p>
        <p className="flex items-center gap-1 truncate text-[12.5px] text-muted-foreground"><Hash className="size-3" aria-hidden /><span dir="ltr" className="font-mono">{values.slug}</span>{values.description_bn ? ` · ${values.description_bn}` : ""}</p>
      </div>
      <span className="hidden shrink-0 rounded-full bg-[#eef1f3] px-2.5 py-0.5 text-[12px] font-semibold text-[#4a5a65] sm:inline">{toBnDigits(values.count ?? 0)}টি পোস্ট</span>
      <button type="button" onClick={() => setEditing(true)} aria-label="সম্পাদনা" title="সম্পাদনা" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[#f1f4f6] hover:text-primary"><Pencil className="size-4" /></button>
      <RowMenu
        id={values.id!}
        deleteAction={async (fd) => { fd.set("type", type); await deleteCategory(fd); }}
        confirmTitle={`“${values.name_bn}” বিষয়টি মুছবেন?`}
        confirmText={values.count ? `এই বিষয়ের ${toBnDigits(values.count)}টি পোস্ট মুছবে না, তবে সেগুলো বিষয়হীন হয়ে যাবে।` : "বিষয়টি স্থায়ীভাবে মুছে যাবে।"}
      />
    </li>
  );
}

/** "নতুন বিষয়" button that opens the add form above the list. */
export function NewCategory({ type }: { type: "question" | "article" }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[14px] font-semibold text-white hover:bg-[#094e72]">+ নতুন বিষয়</button>;
  return (
    <div className="surface mb-4 w-full p-4">
      <div className="mb-3 flex items-center justify-between"><p className="text-[15px] font-bold text-[#0d3550]">নতুন বিষয়</p><button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ" className="grid size-8 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button></div>
      <CategoryForm type={type} onDone={() => setOpen(false)} />
    </div>
  );
}
