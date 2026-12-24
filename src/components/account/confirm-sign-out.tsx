"use client";
import { useRef } from "react";
import { signOut } from "@/app/actions/auth";
import { useDialog } from "@/components/ui/dialogs";

/** Sign-out form that asks first; wrap the existing logout button with it. */
export function ConfirmSignOut({ children, className }: { children: React.ReactNode; className?: string }) {
  const dialog = useDialog();
  const form = useRef<HTMLFormElement>(null);
  const confirmed = useRef(false);
  return (
    <form
      ref={form}
      action={signOut}
      className={className}
      onSubmit={async (e) => {
        if (confirmed.current) return;
        e.preventDefault();
        if (await dialog.confirm({ title: "লগআউট করবেন?", message: "এই ডিভাইস থেকে আপনার অ্যাকাউন্ট বের হয়ে যাবে। আবার ব্যবহার করতে লগইন করতে হবে।", tone: "danger", confirmText: "লগআউট", cancelText: "না, থাকুন" })) {
          confirmed.current = true;
          // The menu holding this form may have closed while the dialog was open, so call the action directly.
          if (form.current?.isConnected) form.current.requestSubmit();
          else { await signOut(); window.location.href = "/"; }
        }
      }}
    >
      {children}
    </form>
  );
}
