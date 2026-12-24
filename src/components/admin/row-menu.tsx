"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useDialog } from "@/components/ui/dialogs";

/** Row actions: an edit button, and a ⋯ menu with view on site and delete (asks first). */
export function RowMenu({ id, editHref, viewHref, deleteAction, confirmTitle = "মুছে ফেলবেন?", confirmText = "এটি স্থায়ীভাবে মুছে যাবে এবং আর ফেরত আনা যাবে না।" }: {
  id: string; editHref?: string; viewHref?: string | null; deleteAction?: (fd: FormData) => Promise<void>; confirmTitle?: string; confirmText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const dialog = useDialog();
  const router = useRouter();
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[#f1f4f6]";
  return (
    <div className="flex shrink-0 items-center gap-1">
      {editHref && <Link href={editHref} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#cfd8de] px-3 text-[13px] font-semibold text-[#0d3550] hover:border-primary hover:text-primary"><Pencil className="size-3.5" />সম্পাদনা</Link>}
      {(viewHref || deleteAction) && (
        <div ref={ref} className="relative">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-label="আরও" aria-expanded={open} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[#f1f4f6] hover:text-foreground">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </button>
          {open && (
            <div role="menu" className="absolute right-0 top-9 z-20 w-48 rounded-xl border bg-white p-1.5 shadow-[0_6px_24px_rgba(13,53,80,0.14)]">
              {viewHref && <a role="menuitem" href={viewHref} target="_blank" rel="noreferrer" className={item}><ExternalLink className="size-4 text-muted-foreground" />সাইটে দেখুন</a>}
              {deleteAction && (
                <button role="menuitem" type="button" className={`${item} text-destructive`} onClick={async () => {
                  setOpen(false);
                  if (!(await dialog.confirm({ title: confirmTitle, message: confirmText, tone: "danger", confirmText: "মুছে ফেলুন" }))) return;
                  start(async () => { const fd = new FormData(); fd.set("id", id); await deleteAction(fd); router.refresh(); });
                }}><Trash2 className="size-4" />মুছে ফেলুন</button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
