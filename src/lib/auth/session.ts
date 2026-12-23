import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { roleAtLeast, type UserRole } from "@/lib/storage/categories";
import { readSession } from "./core";

export interface SessionUser {
  id: string;
  email: string | null;
  /** Effective role: staff roles apply only after the emailed login code is verified. */
  role: UserRole;
  /** Role stored in the profile, regardless of verification. */
  actualRole: UserRole;
  /** Staff member whose session still needs the emailed login code. */
  needsOtp: boolean;
  sessionId: string | null;
  displayName: string | null;
}

/** Current user from the session cookie, with their role and staff verification. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  await connection(); // always per-request: never prerender a page that depends on the session
  const session = await readSession().catch(() => null);
  if (!session) return null;

  const db = await getDb();
  const row = await db.d1
    .prepare(
      `SELECT p.role, p.display_name AS displayName,
              EXISTS (SELECT 1 FROM staff_sessions ss WHERE ss.session_id = ?) AS verified
         FROM profiles p WHERE p.id = ?`,
    )
    .bind(session.id, session.userId)
    .first<{ role: UserRole; displayName: string | null; verified: number }>();

  const actualRole: UserRole = row?.role ?? "member";
  const verified = !roleAtLeast(actualRole, "editor") || row?.verified === 1;
  return {
    id: session.userId,
    email: session.email,
    role: verified ? actualRole : "member",
    actualRole,
    needsOtp: !verified,
    sessionId: session.id,
    displayName: row?.displayName ?? null,
  };
});
