"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getDb } from "@/lib/db";
import { safeNextPath } from "@/lib/auth/redirect";
import type { FormState } from "@/components/ui/form-message";
import { verifyCaptcha } from "@/lib/captcha";
import { getSessionUser } from "@/lib/auth/session";
import { checkLoginCode, markSessionVerified, sendLoginCode, staffOtpEnabled } from "@/lib/auth/otp";
import { logActivity } from "@/lib/audit";
import { finishSignIn, googleAuthEnabled, googleClientId } from "@/lib/auth/finish-sign-in";
import {
  clientIp, destroyOtherSessions, destroySession, hashPassword, issueEmailToken, rateLimit, readSession, sha256, verifyPassword,
} from "@/lib/auth/core";
import { sendConfirmEmail, sendPasswordChangedEmail, sendResetEmail } from "@/lib/email";

const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/**
 * Google's own button (Google Identity Services) returns a signed ID token in
 * the browser. It is verified here (signature, audience, issuer, expiry and
 * nonce); the account is found by Google id or verified email, or created.
 */
export async function signInWithGoogleIdToken(input: { credential: string; nonce: string; next?: string }): Promise<{ ok: true; redirectTo: string } | { ok: false; message: string }> {
  const fail = { ok: false as const, message: "Google দিয়ে লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।" };
  const clientId = googleClientId();
  if (!googleAuthEnabled() || !clientId) return { ok: false, message: "Google দিয়ে লগইন এই মুহূর্তে চালু নেই।" };
  const parsed = z.object({ credential: z.string().min(20).max(4096), nonce: z.string().min(16).max(128) }).safeParse(input);
  if (!parsed.success) return fail;
  const next = safeNextPath(input.next, "");

  let claims: { sub: string; email: string; name?: string };
  try {
    const { payload } = await jwtVerify(parsed.data.credential, GOOGLE_JWKS, {
      audience: clientId,
      issuer: ["https://accounts.google.com", "accounts.google.com"],
    });
    if (payload.nonce !== (await sha256Hex(parsed.data.nonce))) return fail;
    if (typeof payload.email !== "string" || payload.email_verified !== true || typeof payload.sub !== "string") return fail;
    claims = { sub: payload.sub, email: payload.email.toLowerCase(), name: typeof payload.name === "string" ? payload.name : undefined };
  } catch (e) {
    console.warn("[auth] Google token rejected:", e instanceof Error ? e.message : e);
    return fail;
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const { data: bySub } = await db.from("users").select("id, email, created_at").eq("google_sub", claims.sub).maybeSingle();
  let user: { id: string; email: string; created_at: string } | null = bySub;
  if (!user) {
    const { data: byEmail } = await db.from("users").select("id, email, created_at").eq("email", claims.email).maybeSingle();
    if (byEmail) {
      // Google has verified this address, so the accounts are the same person.
      await db.from("users").update({ google_sub: claims.sub, email_verified_at: now }).eq("id", byEmail.id);
      user = byEmail;
    }
  }
  if (!user) {
    const id = crypto.randomUUID();
    const { error } = await db.from("users").insert({ id, email: claims.email, google_sub: claims.sub, email_verified_at: now });
    if (error) return fail;
    await db.from("profiles").insert({ id, display_name: claims.name?.slice(0, 80) ?? null });
    user = { id, email: claims.email, created_at: now };
  }

  const done = await finishSignIn({ id: user.id, email: user.email }, true, next);
  if (!done.ok) return { ok: false, message: done.message };
  const isNew = Date.now() - new Date(user.created_at).getTime() < 60_000;
  const redirectTo = isNew && !done.path.startsWith("/login/verify") ? `${done.path}${done.path.includes("?") ? "&" : "?"}welcome=1` : done.path;
  return { ok: true, redirectTo };
}

async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const email = z.email({ message: "সঠিক ইমেইল ঠিকানা লিখুন।" }).trim().toLowerCase();
const password = z.string().min(8, { message: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" }).max(72);

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

const TOO_MANY = "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";

const captchaFail = (message: string): FormState => ({ ok: false, message, fieldErrors: { captcha_answer: [message] } });

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email, password: z.string().min(1, { message: "পাসওয়ার্ড লিখুন।" }) }).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, message: "তথ্যগুলো ঠিকভাবে পূরণ করুন।", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const captcha = await verifyCaptcha(formData);
  if (!captcha.ok) return captchaFail(captcha.message);

  const remember = formData.get("remember") === "on";

  if (!(await rateLimit(`login:${parsed.data.email}`, 8, 900)) || !(await rateLimit(`login-ip:${await clientIp()}`, 30, 900))) {
    return { ok: false, message: TOO_MANY };
  }
  const db = await getDb();
  const { data: user } = await db.from("users").select("id, email, password_hash, email_verified_at").eq("email", parsed.data.email).maybeSingle();
  const check = await verifyPassword(parsed.data.password, user?.password_hash ?? null);
  if (!user || !check.ok) return { ok: false, message: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" };
  if (!user.email_verified_at) {
    await sendConfirmation(user.id, user.email, null);
    return { ok: false, message: "আপনার ইমেইল এখনো যাচাই করা হয়নি। ইনবক্সে নতুন একটি যাচাই লিংক পাঠানো হয়েছে।" };
  }
  if (check.upgrade) await db.from("users").update({ password_hash: await hashPassword(parsed.data.password) }).eq("id", user.id);

  const next = safeNextPath(formData.get("next"), "");
  const done = await finishSignIn({ id: user.id, email: user.email }, remember, next);
  if (!done.ok) return { ok: false, message: done.message };
  redirect(done.path);
}

async function sendConfirmation(userId: string, email: string, name: string | null) {
  const token = await issueEmailToken(userId, "confirm", 24 * 60);
  await sendConfirmEmail(email, name, `${await siteOrigin()}/auth/confirm?token=${token}`);
}

const otpSchema = z.string().trim().min(1, { message: "ইমেইলে পাওয়া ৬ সংখ্যার কোডটি লিখুন।" });

/** Second step for staff: checks the emailed code. */
export async function verifyLoginCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const next = safeNextPath(formData.get("next"), "/admin");
  if (!user.needsOtp) redirect(next);
  const parsed = otpSchema.safeParse(formData.get("code"));
  if (!parsed.success || !user.sessionId) return { ok: false, message: "ইমেইলে পাওয়া ৬ সংখ্যার কোডটি লিখুন।" };

  const result = await checkLoginCode(user.sessionId, user.id, parsed.data);
  if (result === "ok") {
    await logActivity({ ...user, role: user.actualRole }, { action: "auth.login", entity: "user", entityId: user.id, summary: "দুই-ধাপ যাচাই করে লগইন" });
    // A full page load (done by the form) guarantees every part of the site
    // sees the newly verified session; a client-side redirect could reuse stale state.
    return { ok: true, message: "যাচাই সম্পন্ন হয়েছে। প্রবেশ করানো হচ্ছে…", redirectTo: next };
  }
  if (result === "locked") {
    await destroySession();
    return { ok: false, message: "অনেকবার ভুল কোড দেওয়া হয়েছে, তাই নিরাপত্তার জন্য লগআউট করা হয়েছে।", redirectTo: "/login?notice=otp_locked" };
  }
  if (result === "expired") return { ok: false, message: "কোডের মেয়াদ শেষ বা কোড পাঠানো হয়নি। 'আবার কোড পাঠান' চাপুন।" };
  return { ok: false, message: "কোডটি সঠিক নয়। ইমেইলের সর্বশেষ কোডটি দেখে আবার লিখুন।" };
}

export async function resendLoginCode(_prev: FormState, _formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.needsOtp || !user.sessionId || !user.email) return { ok: false, message: "এই সেশনের জন্য কোডের প্রয়োজন নেই।" };
  if (!staffOtpEnabled()) {
    await markSessionVerified(user.sessionId, user.id);
    redirect("/admin");
  }
  const sent = await sendLoginCode({ sessionId: user.sessionId, userId: user.id, email: user.email, name: user.displayName });
  return sent.ok ? { ok: true, message: "নতুন কোড আপনার ইমেইলে পাঠানো হয়েছে।" } : { ok: false, message: sent.message };
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({
      name: z.string().trim().min(2, { message: "আপনার নাম লিখুন।" }).max(80),
      email,
      password,
      confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, { message: "দুটি পাসওয়ার্ড মিলছে না।", path: ["confirm"] })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "তথ্যগুলো ঠিকভাবে পূরণ করুন।", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const captcha = await verifyCaptcha(formData);
  if (!captcha.ok) return captchaFail(captcha.message);

  if (!(await rateLimit(`signup:${await clientIp()}`, 5, 3600))) return { ok: false, message: TOO_MANY };
  const db = await getDb();
  const { data: existing } = await db.from("users").select("id, email_verified_at").eq("email", parsed.data.email).maybeSingle();
  if (existing?.email_verified_at) return { ok: false, message: "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। লগইন করুন বা পাসওয়ার্ড রিসেট করুন।" };
  const passwordHash = await hashPassword(parsed.data.password);
  let userId = existing?.id;
  if (userId) {
    // Unconfirmed earlier sign-up: refresh its details and send a new link.
    await db.from("users").update({ password_hash: passwordHash }).eq("id", userId);
    await db.from("profiles").update({ display_name: parsed.data.name }).eq("id", userId);
  } else {
    userId = crypto.randomUUID();
    const { error } = await db.from("users").insert({ id: userId, email: parsed.data.email, password_hash: passwordHash });
    if (error) return { ok: false, message: "অ্যাকাউন্ট খোলা যায়নি। আবার চেষ্টা করুন।" };
    await db.from("profiles").insert({ id: userId, display_name: parsed.data.name });
  }
  await sendConfirmation(userId, parsed.data.email, parsed.data.name);
  return { ok: true, message: "প্রায় হয়ে গেছে! আপনার ইমেইলে একটি যাচাই লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন।" };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { ok: false, message: "সঠিক ইমেইল ঠিকানা লিখুন।" };
  const captcha = await verifyCaptcha(formData);
  if (!captcha.ok) return captchaFail(captcha.message);
  if (!(await rateLimit(`reset:${parsed.data}`, 3, 3600)) || !(await rateLimit(`reset-ip:${await clientIp()}`, 10, 3600))) {
    return { ok: false, message: TOO_MANY };
  }
  const { data: user } = await (await getDb()).from("users").select("id, email").eq("email", parsed.data).maybeSingle();
  if (user) {
    const token = await issueEmailToken(user.id, "reset", 60);
    await sendResetEmail(user.email, `${await siteOrigin()}/auth/confirm?token=${token}`);
  }
  // Same answer whether or not the account exists (prevents email enumeration).
  return { ok: true, message: "এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড পরিবর্তনের লিংক পাঠানো হয়েছে।" };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "দুটি পাসওয়ার্ড মিলছে না।", path: ["confirm"] })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "তথ্যগুলো ঠিকভাবে পূরণ করুন।", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const session = await readSession();
  if (!session) return { ok: false, message: "লিংকের মেয়াদ শেষ হয়ে গেছে। আবার পাসওয়ার্ড রিসেটের অনুরোধ করুন।" };
  await setNewPassword(session.userId, session.email, parsed.data.password, session.id);
  redirect("/account?password=updated");
}

/** Logged-in password change: confirms the current password first. */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user?.email) redirect("/login?next=/account/password");
  const parsed = z
    .object({ current: z.string().min(1, { message: "বর্তমান পাসওয়ার্ড লিখুন।" }), password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "দুটি পাসওয়ার্ড মিলছে না।", path: ["confirm"] })
    .refine((d) => d.password !== d.current, { message: "নতুন পাসওয়ার্ড বর্তমানটির থেকে আলাদা হতে হবে।", path: ["password"] })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "তথ্যগুলো ঠিকভাবে পূরণ করুন।", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const { data: row } = await (await getDb()).from("users").select("password_hash").eq("id", user.id).maybeSingle();
  if (row?.password_hash) {
    const check = await verifyPassword(parsed.data.current, row.password_hash);
    if (!check.ok) return { ok: false, message: "বর্তমান পাসওয়ার্ড সঠিক নয়।", fieldErrors: { current: ["বর্তমান পাসওয়ার্ড সঠিক নয়।"] } };
  }
  await setNewPassword(user.id, user.email, parsed.data.password, user.sessionId);
  redirect("/account?password=updated");
}

/** Saves a new password, signs out other devices and notifies the owner. */
async function setNewPassword(userId: string, emailAddr: string, newPassword: string, keepSessionId: string | null) {
  await (await getDb()).from("users").update({ password_hash: await hashPassword(newPassword) }).eq("id", userId);
  await destroyOtherSessions(userId, keepSessionId);
  await sendPasswordChangedEmail(emailAddr);
}

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/");
}
