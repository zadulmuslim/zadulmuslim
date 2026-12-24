"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useDialog } from "@/components/ui/dialogs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NativeSelect } from "@/components/ui/native-select";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { RowMenu } from "./row-menu";
import { StatusBadge } from "./status-badge";
import { toBnDigits } from "@/lib/utils";

export interface BulkRow {
  id: string;
  title: string;
  meta: string;
  status: string;
  editHref: string;
  viewHref?: string | null;
}

/** List with checkboxes and a bulk-action bar (publish, delete, move to category…). */
export function BulkList({
  rows,
  ops,
  categories,
  bulkAction,
  deleteAction,
  noun,
  emptyText,
}: {
  rows: BulkRow[];
  ops: { value: string; label: string; danger?: boolean }[];
  categories: { id: string; name_bn: string }[];
  bulkAction: (prev: FormState, fd: FormData) => Promise<FormState>;
  deleteAction: (fd: FormData) => Promise<void>;
  noun: string;
  emptyText: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [op, setOp] = useState("");
  const [state, action] = useActionState(bulkAction, null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      setSelected(new Set());
      setOp("");
      router.refresh();
    }
  }, [state, router]);

  const all = rows.length > 0 && selected.size === rows.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const danger = ops.find((o) => o.value === op)?.danger;
  const dialog = useDialog();
  const confirmed = useRef(false);

  return (
    <div>
      <FormMessage state={state} className="mb-3" />
      <div className="surface overflow-visible">
        <form
          action={action}
          onSubmit={async (e) => {
            if (!danger || confirmed.current) {
              confirmed.current = false;
              return;
            }
            e.preventDefault();
            const form = e.currentTarget;
            const ok = await dialog.confirm({
              title: `${toBnDigits(selected.size)}টি ${noun} মুছে ফেলবেন?`,
              message: "বাছাই করা সবগুলো স্থায়ীভাবে মুছে যাবে এবং আর ফেরত আনা যাবে না।",
              tone: "danger",
            });
            if (ok) {
              confirmed.current = true;
              form.requestSubmit();
            }
          }}
          className="flex min-h-12 flex-wrap items-center gap-3 rounded-t-xl border-b bg-[#f7f9fb] px-4 py-2"
        >
          {[...selected].map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={all}
              onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))}
              className="size-4 accent-[var(--primary)]"
              aria-label="সব বাছাই করুন"
            />
            {selected.size ? `${toBnDigits(selected.size)}টি বাছাই করা` : "সব বাছাই"}
          </label>
          {selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect name="op" value={op} onChange={(e) => setOp(e.target.value)} className="h-9 w-44" aria-label="কাজ বেছে নিন">
                <option value="">– কাজ বেছে নিন –</option>
                {ops.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </NativeSelect>
              {op === "category" && (
                <NativeSelect name="category_id" className="h-9 w-44" aria-label="নতুন বিষয়" required>
                  <option value="">– বিষয় –</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
                </NativeSelect>
              )}
              <SubmitButton size="sm" disabled={!op} variant={danger ? "outline" : "default"} className={danger ? "border-destructive text-destructive" : ""} pendingText="…">
                প্রয়োগ করুন
              </SubmitButton>
            </div>
          )}
        </form>
        {rows.length ? (
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.id} className={`flex items-start gap-3 px-4 py-3 sm:items-center ${selected.has(r.id) ? "bg-[#eef6fb]" : "hover:bg-[#f9fbfc]"}`}>
                <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="mt-1 size-4 shrink-0 accent-[var(--primary)] sm:mt-0" aria-label={`বাছাই: ${r.title}`} />
                <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                  <Link href={r.editHref} className="block min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold text-[#0d3550] hover:text-primary">{r.title}</span>
                    <span className="block truncate text-[12.5px] text-muted-foreground">{r.meta}</span>
                  </Link>
                  <div className="mt-2 flex items-center justify-between gap-2 sm:mt-0 sm:justify-end">
                    <StatusBadge status={r.status} />
                    <RowMenu id={r.id} editHref={r.editHref} viewHref={r.viewHref} deleteAction={deleteAction} confirmTitle={`এই ${noun}টি মুছে ফেলবেন?`} confirmText={`“${r.title}” স্থায়ীভাবে মুছে যাবে এবং আর ফেরত আনা যাবে না।`} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-muted-foreground">{emptyText}</p>
        )}
      </div>
    </div>
  );
}
