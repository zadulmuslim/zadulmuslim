# Email – Resend

All email is sent by the app itself through Resend's HTTP API (`src/lib/email.ts`), from
`যাদুল মুসলিম <no-reply@zadulmuslim.org>`. The domain is verified in Resend; its DNS records
live in Cloudflare (DNS only).

| Email | When |
|---|---|
| Confirm your email | After sign-up (link to `/auth/confirm`) |
| Reset password | "Forgot password" (link valid 60 minutes) |
| Password changed | After any password change |
| Email address changed | Sent to the old address after an email change |
| Login code (6 digits, 10 minutes) | Editor, admin or super admin signs in |
| "Your question was answered" | An answered question is published and the asker opted in |

Setup: the only secret is **`RESEND_API_KEY`** on the Worker (Settings → Variables and Secrets).
`EMAIL_FROM` is set in `wrangler.jsonc`. Without the key nothing is sent and the admin dashboard shows a warning.

## Login security

- **Passwords:** PBKDF2-SHA256 (WebCrypto). Accounts imported from the old site keep working; their hash is upgraded on the next login.
- **Sessions:** a random token in an httpOnly cookie (`zm_session`); only its SHA-256 hash is stored in D1.
- **Staff two-step login:** after the password, staff get a code by email. Five wrong codes sign the session out.
- **Captcha:** login, sign-up, forgot-password and the question form show a small sum drawn as an image (`/api/captcha`). Challenges are HMAC-signed, expire after 10 minutes and can be used once.
- **Rate limits** (D1): sign-in, sign-up and reset requests are limited per email and per IP.
- **Remember me:** unticked, the login lasts 24 hours or until the browser closes; ticked, 90 days on that device.
