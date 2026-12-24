"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";

/** Removes one saved item from the account, then refreshes the list. */
export function RemoveBookmark({ kind, refKey, label }: { kind: string; refKey: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={`${label} সরান`}
      title="সরান"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind, add: [], remove: [refKey] }) }).catch(() => {});
        router.refresh();
      }}
      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-[#a1352b] disabled:opacity-40"
    >
      <X className="size-4" />
    </button>
  );
}
