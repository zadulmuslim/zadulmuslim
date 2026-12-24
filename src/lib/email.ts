import "server-only";
import { siteConfig } from "@/config/site";

/**
 * Transactional email through Resend's HTTP API (no SDK needed).
 * Only the RESEND_API_KEY Worker secret is required; EMAIL_FROM is optional
 * (defaults to "Zadulmuslim <no-reply@zadulmuslim.org>" – the domain must be
 * verified in Resend). All account emails (confirm, reset, OTP) are sent
 * from here. Without a key nothing is sent.
 */
export const DEFAULT_FROM = "Zadulmuslim <no-reply@zadulmuslim.org>";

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

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans Bengali',sans-serif";

/**
 * The one layout for every email: logo on white, compact card, English copy.
 * `code` shows a one-time code; `rows` a small label/value table; `note` a quiet line under the button.
 */
export function brandedEmail({ heading, paragraphs, button, code, rows, note, preheader, greeting = true }: {
  heading: string; paragraphs: string[]; button?: { label: string; url: string }; code?: string;
  rows?: [string, string][]; note?: string; preheader?: string; greeting?: boolean;
}): string {
  const p = (t: string) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#33434e;">${t}</p>`;
  const body = paragraphs.map(p).join("");
  const codeBox = code ? `<div style="margin:6px 0 16px;padding:14px 0;border-radius:8px;background:#f3f7fa;border:1px solid #dbe6ee;text-align:center;font-family:Consolas,Menlo,'Courier New',monospace;font-size:28px;font-weight:700;letter-spacing:8px;color:#0d3550;">${esc(code)}</div>` : "";
  const table = rows?.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 14px;border:1px solid #e3e9ee;border-radius:8px;border-collapse:separate;">${rows.map(([k, v], i) => `<tr><td style="padding:8px 12px;width:110px;font-size:12.5px;color:#6b7a85;vertical-align:top;${i ? "border-top:1px solid #eef2f5;" : ""}">${esc(k)}</td><td style="padding:8px 12px;font-size:13.5px;color:#1c2b36;${i ? "border-top:1px solid #eef2f5;" : ""}">${v}</td></tr>`).join("")}</table>` : "";
  const btn = button ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 14px;"><tr><td style="border-radius:8px;background:#0b5f8a;"><a href="${esc(button.url)}" target="_blank" style="display:inline-block;padding:10px 20px;font-family:${FONT};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${esc(button.label)}</a></td></tr></table>` : "";
  const fallback = button ? `<p style="margin:0 0 12px;font-size:12px;line-height:1.5;color:#6b7a85;">If the button does not work, copy this link into your browser:<br><a href="${esc(button.url)}" style="color:#0b5f8a;word-break:break-all;">${esc(button.url)}</a></p>` : "";
  const year = new Date().getFullYear();
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f3f6f8;font-family:${FONT};color:#1c2b36;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6f8;"><tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e3e9ee;border-radius:10px;border-collapse:separate;">
<tr><td style="height:4px;background:#0b5f8a;border-radius:10px 10px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:16px 24px 12px;border-bottom:1px solid #eef2f5;"><a href="${siteConfig.url}" style="text-decoration:none;"><img src="${siteConfig.url}/brand/email-logo.png" width="130" height="60" alt="${esc(siteConfig.name)}" style="display:block;border:0;height:auto;width:130px;"></a></td></tr>
<tr><td style="padding:20px 24px 8px;">
<h1 style="margin:0 0 12px;font-size:18px;line-height:1.35;font-weight:700;color:#0d3550;">${esc(heading)}</h1>
${greeting ? p("Assalamu alaikum,") : ""}${body}${codeBox}${table}${btn}${fallback}${note ? `<p style="margin:0 0 12px;font-size:12.5px;line-height:1.5;color:#6b7a85;">${note}</p>` : ""}
<p style="margin:4px 0 14px;font-size:14px;line-height:1.6;color:#33434e;">Regards,<br><strong style="color:#0d3550;">The ${esc(siteConfig.name)} Team</strong></p>
</td></tr>
<tr><td style="padding:12px 24px;background:#f7f9fb;border-top:1px solid #eef2f5;border-radius:0 0 10px 10px;font-size:11.5px;line-height:1.6;color:#6b7a85;">
${esc(siteConfig.name)} · Islamic knowledge in Bangla, from the Quran and Sunnah<br>
<a href="${siteConfig.url}" style="color:#0b5f8a;text-decoration:none;">zadulmuslim.org</a> · <a href="mailto:${siteConfig.contact.email}" style="color:#0b5f8a;text-decoration:none;">${siteConfig.contact.email}</a><br>
© ${year} ${esc(siteConfig.name)}. You received this email because of activity on your account or a request you made.
</td></tr>
</table></td></tr></table></body></html>`;
}

export { esc as escapeHtml };

// ── Account emails  ──
export async function sendConfirmEmail(to: string, name: string | null, url: string) {
  return sendEmail({
    to,
    subject: "Confirm your email address – Zadulmuslim",
    html: brandedEmail({
      heading: "Confirm your email address",
      preheader: "One click to activate your Zadulmuslim account.",
      paragraphs: [`${name ? `Dear ${esc(name)}, t` : "T"}hank you for creating a Zadulmuslim account. Please confirm your email address to activate it.`],
      button: { label: "Confirm email address", url },
      note: "This link expires in 24 hours. If you did not create an account, you can ignore this email.",
    }),
    text: `Confirm your Zadulmuslim email address: ${url}
This link expires in 24 hours. If you did not create an account, ignore this email.`,
  });
}

export async function sendResetEmail(to: string, url: string) {
  return sendEmail({
    to,
    subject: "Reset your password – Zadulmuslim",
    html: brandedEmail({
      heading: "Reset your password",
      preheader: "Use this link to choose a new password.",
      paragraphs: ["We received a request to reset the password for your Zadulmuslim account. Click the button below to choose a new one."],
      button: { label: "Reset password", url },
      note: "This link expires in 1 hour and can be used once. If you did not request a reset, ignore this email; your password will stay the same.",
    }),
    text: `Reset your Zadulmuslim password (link valid for 1 hour): ${url}
If you did not request this, ignore this email.`,
  });
}

export async function sendPasswordChangedEmail(to: string) {
  return sendEmail({
    to,
    subject: "Your password was changed – Zadulmuslim",
    html: brandedEmail({
      heading: "Your password was changed",
      preheader: "A security notice about your account.",
      paragraphs: ["The password for your Zadulmuslim account was just changed, and all other devices were signed out."],
      button: { label: "Secure my account", url: `${siteConfig.url}/forgot-password` },
      note: "If this was you, no action is needed. If not, reset your password right away and let us know.",
    }),
    text: "Your Zadulmuslim password was changed and other devices were signed out. If this was not you, reset your password right away.",
  });
}
