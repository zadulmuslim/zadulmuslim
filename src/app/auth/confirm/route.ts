import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { consumeEmailToken, createSession } from "@/lib/auth/core";
import { sendEmail, brandedEmail } from "@/lib/email";

/**
 * Landing route for links in account emails: sign-up confirmation,
 * password reset and email change. Tokens are single-use and hashed in D1,
 * so the link works in any browser (including the Gmail app).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const go = (path: string) => NextResponse.redirect(new URL(path, origin));
  const token = searchParams.get("token");
  if (!token || token.length < 20) return go("/login?notice=link_invalid");

  try {
    const result = await consumeEmailToken(token);
    if (result.status !== "ok") return go(`/login?notice=${result.status === "expired" ? "link_expired" : "link_invalid"}`);
    const db = await getDb();
    const now = new Date().toISOString();

    if (result.purpose === "confirm") {
      await db.from("users").update({ email_verified_at: now }).eq("id", result.userId);
      await createSession(result.userId, true);
      return go("/account?welcome=1");
    }
    if (result.purpose === "reset") {
      // Opening the reset link proves control of the inbox; sign in for this browser only.
      await db.from("users").update({ email_verified_at: now }).eq("id", result.userId).is("email_verified_at", null);
      await createSession(result.userId, false);
      return go("/reset-password");
    }
    if (result.purpose === "email_change" && result.newEmail) {
      const { data: old } = await db.from("users").select("email").eq("id", result.userId).maybeSingle();
      const { error } = await db.from("users").update({ email: result.newEmail, email_verified_at: now }).eq("id", result.userId);
      if (error) return go("/account?notice=email_taken");
      if (old?.email) {
        await sendEmail({
          to: old.email,
          subject: "Your email address was changed – Zadulmuslim",
          html: brandedEmail({
            heading: "Your email address was changed",
            preheader: "A security notice about your account.",
            paragraphs: [`The email address on your Zadulmuslim account was changed to <strong>${result.newEmail.replace(/[<>&"]/g, "")}</strong>. This address will no longer receive account emails.`],
            note: "If you did not make this change, contact us right away by replying to this email.",
          }),
          text: `The email address on your Zadulmuslim account was changed to ${result.newEmail}. If you did not make this change, reply to this email right away.`,
        });
      }
      return go("/account?email=updated");
    }
  } catch (e) {
    console.error("[auth/confirm]", e);
  }
  return go("/login?notice=link_invalid");
}
