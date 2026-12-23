import "server-only";
import { getDb } from "@/lib/db";
import { roleAtLeast } from "@/lib/storage/categories";
import { markSessionVerified, sendLoginCode, staffOtpEnabled } from "@/lib/auth/otp";
import { createSession } from "@/lib/auth/core";

/**
 * After a successful sign-in (password or Google): creates the session, and
 * staff accounts must also pass the emailed login code. Returns where to go next.
 */
export async function finishSignIn(
  user: { id: string; email: string },
  remember: boolean,
  next: string,
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  let sessionId: string;
  try {
    sessionId = await createSession(user.id, remember);
  } catch (e) {
    console.error("[auth] session", e);
    return { ok: false, message: "লগইন সেশন তৈরি করা যায়নি। আবার চেষ্টা করুন।" };
  }
  const { data: profile } = await (await getDb()).from("profiles").select("role, display_name").eq("id", user.id).maybeSingle();
  if (profile && roleAtLeast(profile.role, "editor")) {
    if (staffOtpEnabled()) {
      const sent = await sendLoginCode({ sessionId, userId: user.id, email: user.email, name: profile.display_name });
      const q = new URLSearchParams({ ...(next ? { next } : {}), ...(sent.ok ? { sent: "1" } : {}) });
      return { ok: true, path: `/login/verify?${q}` };
    }
    // Email not configured yet: two-step login cannot run, so the session is trusted.
    console.warn("[auth] staff OTP skipped: RESEND_API_KEY not configured");
    await markSessionVerified(sessionId, user.id);
  }
  return { ok: true, path: next || "/account" };
}

/** Google sign-in is shown when GOOGLE_AUTH_ENABLED=true and a client id is set. */
export function googleAuthEnabled(): boolean {
  return process.env.GOOGLE_AUTH_ENABLED === "true";
}

/** OAuth client ID for Google's own sign-in button (public, not a secret). */
export function googleClientId(): string | null {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  return id && id.endsWith(".apps.googleusercontent.com") ? id : null;
}
