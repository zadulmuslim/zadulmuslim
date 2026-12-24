"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionUser } from "@/lib/auth/action-guard";
import { getDb } from "@/lib/db";
import { logActivity } from "@/lib/audit";

/** Staff: move a reader's report along (reviewing, resolved, dismissed, back to new), add a note, or delete it. */
export async function updateReport(id: string, op: "new" | "reviewing" | "resolved" | "dismissed" | "delete", note?: string): Promise<{ error?: string }> {
  const { user, error } = await actionUser("editor");
  if (!user) return { error };
  if (!z.uuid().safeParse(id).success) return { error: "রিপোর্টটি পাওয়া যায়নি।" };
  const db = await getDb();
  if (op === "delete") {
    await db.d1.prepare("DELETE FROM content_reports WHERE id = ?").bind(id).run();
  } else {
    const done = op === "resolved" || op === "dismissed";
    await db.d1.prepare("UPDATE content_reports SET status = ?, admin_note = COALESCE(?, admin_note), handled_by = ?, handled_at = ? WHERE id = ?")
      .bind(op, note?.trim().slice(0, 1000) || null, user.id, done ? new Date().toISOString() : null, id).run();
  }
  await logActivity(user, { action: `report.${op}`, entity: "report", entityId: id, summary: `রিপোর্ট: ${op}` });
  revalidatePath("/admin/reports");
  revalidatePath("/admin", "layout");
  return {};
}
