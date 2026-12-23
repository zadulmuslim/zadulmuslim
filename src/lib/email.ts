import "server-only";
import { siteConfig } from "@/config/site";

/**
 * Transactional email through Resend's HTTP API (no SDK needed).
 * Only the RESEND_API_KEY Worker secret is required; EMAIL_FROM is optional
 * (defaults to "যাদুল মুসলিম <no-reply@zadulmuslim.org>" — the domain must be
 * verified in Resend). All account emails (confirm, reset, OTP) are sent
 * from here. Without a key nothing is sent.
 */
export const DEFAULT_FROM = "যাদুল মুসলিম <no-reply@zadulmuslim.org>";

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; replyTo?: string }): Promise<{ sent: boolean; reason?: string }> {
  if (!emailConfigured()) return { sent: false, reason: "not_configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || DEFAULT_FROM,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        reply_to: msg.replyTo || process.env.EMAIL_REPLY_TO || siteConfig.contact.email,
      }),
    });
    if (!res.ok) {
      console.error("[email]", res.status, await res.text().catch(() => ""));
      return { sent: false, reason: "provider_error" };
    }
    return { sent: true };
  } catch (err) {
    console.error("[email]", err);
    return { sent: false, reason: "network_error" };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Branded wrapper for every account email. */
export function brandedEmail({ heading, paragraphs, button }: { heading: string; paragraphs: string[]; button?: { label: string; url: string } }): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.8;">${p}</p>`).join("");
  const btn = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:22px auto;"><tr><td align="center" style="border-radius:999px;background:#e0a43a;"><a href="${esc(button.url)}" target="_blank" style="display:inline-block;padding:13px 30px;font-size:16px;font-weight:700;color:#0c3b5a;text-decoration:none;border-radius:999px;">${esc(button.label)}</a></td></tr></table>`
    : "";
  return `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f8f5ee;font-family:'Noto Serif Bengali','Noto Sans Bengali',Georgia,serif;color:#1c2b36;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f5ee;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="background:#0c3b5a;border-radius:16px 16px 0 0;border-bottom:4px solid #e0a43a;padding:20px 26px;">
<div style="font-size:22px;font-weight:700;color:#fff;">${siteConfig.nameBn}</div><div style="font-size:12px;color:#fbe9c6;">${siteConfig.tagline}</div></td></tr>
<tr><td style="background:#fff;padding:28px 26px;border-left:1px solid #e4ded1;border-right:1px solid #e4ded1;">
<h1 style="margin:0 0 14px;font-size:21px;color:#0a6c9e;">${esc(heading)}</h1>
<p style="margin:0 0 10px;font-size:15px;">আসসালামু আলাইকুম,</p>${body}${btn}</td></tr>
<tr><td style="background:#0c3b5a;border-radius:0 0 16px 16px;padding:16px 26px;text-align:center;font-size:12px;color:#d6e6f0;">
${siteConfig.nameBn} · ${siteConfig.footerAbout}<br><a href="${siteConfig.url}" style="color:#fbe9c6;text-decoration:none;">www.zadulmuslim.org</a> &nbsp;·&nbsp; <a href="mailto:${siteConfig.contact.email}" style="color:#fbe9c6;text-decoration:none;">${siteConfig.contact.email}</a></td></tr>
</table></td></tr></table></body></html>`;
}

export { esc as escapeHtml };

// ── Account emails  ──
export async function sendConfirmEmail(to: string, name: string | null, url: string) {
  return sendEmail({
    to,
    subject: "আপনার ইমেইল যাচাই করুন — যাদুল মুসলিম",
    html: brandedEmail({
      heading: "ইমেইল যাচাই করুন",
      paragraphs: [
        `${name ? `প্রিয় ${esc(name)}, ` : ""}যাদুল মুসলিমে অ্যাকাউন্ট খোলার জন্য জাযাকাল্লাহু খাইরান। নিচের বোতামে চাপ দিয়ে ইমেইল ঠিকানাটি যাচাই করুন।`,
        "লিংকটি ২৪ ঘণ্টা কার্যকর থাকবে। আপনি অ্যাকাউন্ট না খুলে থাকলে এই ইমেইল উপেক্ষা করুন।",
      ],
      button: { label: "ইমেইল যাচাই করুন", url },
    }),
    text: `যাদুল মুসলিমে আপনার ইমেইল যাচাই করুন: ${url}\nলিংকটি ২৪ ঘণ্টা কার্যকর।`,
  });
}

export async function sendResetEmail(to: string, url: string) {
  return sendEmail({
    to,
    subject: "পাসওয়ার্ড পরিবর্তনের লিংক — যাদুল মুসলিম",
    html: brandedEmail({
      heading: "পাসওয়ার্ড পরিবর্তন করুন",
      paragraphs: [
        "আপনার অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তনের অনুরোধ পেয়েছি। নিচের বোতামে চাপ দিয়ে নতুন পাসওয়ার্ড দিন।",
        "লিংকটি ১ ঘণ্টা কার্যকর এবং একবারই ব্যবহার করা যাবে। আপনি অনুরোধ না করে থাকলে এই ইমেইল উপেক্ষা করুন — আপনার পাসওয়ার্ড অপরিবর্তিত থাকবে।",
      ],
      button: { label: "নতুন পাসওয়ার্ড দিন", url },
    }),
    text: `পাসওয়ার্ড পরিবর্তনের লিংক (১ ঘণ্টা কার্যকর): ${url}`,
  });
}

export async function sendPasswordChangedEmail(to: string) {
  return sendEmail({
    to,
    subject: "আপনার পাসওয়ার্ড পরিবর্তন হয়েছে — যাদুল মুসলিম",
    html: brandedEmail({
      heading: "পাসওয়ার্ড পরিবর্তন হয়েছে",
      paragraphs: [
        "আপনার যাদুল মুসলিম অ্যাকাউন্টের পাসওয়ার্ড এইমাত্র পরিবর্তন করা হয়েছে এবং অন্য সব ডিভাইস থেকে লগআউট করা হয়েছে।",
        "এটি আপনি না করে থাকলে দ্রুত “পাসওয়ার্ড ভুলে গেছেন” থেকে পাসওয়ার্ড রিসেট করুন এবং আমাদের জানান।",
      ],
    }),
    text: "আপনার যাদুল মুসলিম অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন হয়েছে। আপনি না করে থাকলে দ্রুত পাসওয়ার্ড রিসেট করুন।",
  });
}
