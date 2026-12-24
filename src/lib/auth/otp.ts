import "server-only";
import { randomInt } from "node:crypto";
import { getDb } from "@/lib/db";
import { brandedEmail, emailConfigured, sendEmail } from "@/lib/email";
import { normalizeDigits, safeEqual, sign } from "./secret";

/**
 * Two-step login for staff (editor, admin, super_admin): after the password,
 * a 6-digit code is emailed. The code is tied to the login session; only
 * after it is entered does getSessionUser() grant staff powers.
 */

export const OTP_TTL_MIN = 10;
const RESEND_COOLDOWN_S = 60;
const MAX_SENDS = 5;
const MAX_ATTEMPTS = 5;

const hash = (sessionId: string, code: string) => sign("login-otp", `${sessionId}:${code}`);

/** Two-step login is on whenever email can be sent. */
export const staffOtpEnabled = () => emailConfigured();

export async function markSessionVerified(sessionId: string, userId: string): Promise<boolean> {
  const db = (await getDb());
  const { error } = await db.from("staff_sessions").upsert({ session_id: sessionId, user_id: userId });
  await db.from("login_otps").delete().eq("session_id", sessionId);
  if (error) console.error("[otp] verify session", error.message);
  return !error;
}

export async function pendingCode(sessionId: string): Promise<{ active: boolean; waitSeconds: number }> {
  const { data } = await (await getDb()).from("login_otps").select("expires_at, last_sent_at").eq("session_id", sessionId).maybeSingle();
  if (!data || new Date(data.expires_at).getTime() < Date.now()) return { active: false, waitSeconds: 0 };
  const wait = RESEND_COOLDOWN_S - Math.floor((Date.now() - new Date(data.last_sent_at).getTime()) / 1000);
  return { active: true, waitSeconds: Math.max(0, wait) };
}

export type SendResult = { ok: true } | { ok: false; message: string };

export async function sendLoginCode(u: { sessionId: string; userId: string; email: string; name?: string | null }): Promise<SendResult> {
  const db = (await getDb());
  const { data: existing } = await db.from("login_otps").select("sends, last_sent_at, expires_at").eq("session_id", u.sessionId).maybeSingle();
  const live = existing && new Date(existing.expires_at).getTime() > Date.now();
  if (live) {
    const since = (Date.now() - new Date(existing.last_sent_at).getTime()) / 1000;
    if (since < RESEND_COOLDOWN_S) return { ok: false, message: `নতুন কোডের জন্য ${Math.ceil(RESEND_COOLDOWN_S - since)} সেকেন্ড অপেক্ষা করুন।` };
    if (existing.sends >= MAX_SENDS) return { ok: false, message: "অনেকবার কোড পাঠানো হয়েছে। কিছুক্ষণ পর আবার লগইন করুন।" };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { error } = await db.from("login_otps").upsert({
    session_id: u.sessionId,
    user_id: u.userId,
    code_hash: hash(u.sessionId, code),
    expires_at: new Date(Date.now() + OTP_TTL_MIN * 60_000).toISOString(),
    attempts: 0,
    sends: live ? existing.sends + 1 : 1,
    last_sent_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[otp] store", error.message);
    return { ok: false, message: "কোড তৈরি করা যায়নি। আবার চেষ্টা করুন।" };
  }

  const spaced = code.split("").join(" ");
  const sent = await sendEmail({
    to: u.email,
    subject: `${code} is your Zadulmuslim sign-in code`,
    html: brandedEmail({
      heading: "Your sign-in code",
      preheader: `${code} is your Zadulmuslim staff sign-in code.`,
      paragraphs: ["Use this code to finish signing in to your Zadulmuslim staff account:"],
      code,
      note: `This code expires in ${OTP_TTL_MIN} minutes. Never share it; Zadulmuslim staff will never ask for it. If you did not try to sign in, change your password right away.`,
    }),
    text: `Your Zadulmuslim sign-in code: ${spaced}\nIt expires in ${OTP_TTL_MIN} minutes. Never share it. If you did not try to sign in, change your password right away.`,
  });
  if (!sent.sent) return { ok: false, message: "ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর 'আবার কোড পাঠান' চাপুন।" };
  return { ok: true };
}

export type VerifyResult = "ok" | "invalid" | "expired" | "locked";

export async function checkLoginCode(sessionId: string, userId: string, input: string): Promise<VerifyResult> {
  const db = (await getDb());
  const code = normalizeDigits(input);
  const { data: row } = await db.from("login_otps").select("code_hash, expires_at, attempts, user_id").eq("session_id", sessionId).maybeSingle();
  if (!row || row.user_id !== userId || new Date(row.expires_at).getTime() < Date.now()) return "expired";
  if (/^\d{6}$/.test(code) && safeEqual(row.code_hash, hash(sessionId, code))) {
    return (await markSessionVerified(sessionId, userId)) ? "ok" : "invalid";
  }
  const attempts = row.attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    await db.from("login_otps").delete().eq("session_id", sessionId);
    return "locked";
  }
  await db.from("login_otps").update({ attempts }).eq("session_id", sessionId);
  return "invalid";
}

export function maskEmail(email: string): string {
  const [user = "", domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(2, user.length - 2))}@${domain}`;
}
