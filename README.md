# যাদুল মুসলিম · Zadulmuslim

**ইসলামী জ্ঞানের আলোয় জীবনের পাথেয়**
কুরআন, হাদীস, ফিকহ, নামাজের সময়, দু'আ ও মাসায়েল – নির্ভরযোগ্য আলেমদের দিকনির্দেশনায়।
Associated platforms: ফিকহ লাইট · হিদায়াহ হাব

**Stack:** Next.js 16 + TypeScript + Tailwind CSS v4 + shadcn/ui · Cloudflare Workers (OpenNext) · Cloudflare D1 · Cloudflare R2 · Resend · GitHub

## Quick start

```bash
npm install
cp .dev.vars.example .dev.vars   # AUTH_SECRET, CRON_SECRET, RESEND_API_KEY (optional)
npm run cf:build && npx wrangler dev
```

Deployment, bindings, secrets and database conventions: [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md).
Files and media: [docs/STORAGE.md](docs/STORAGE.md). Email and login security: [docs/EMAIL.md](docs/EMAIL.md).

### Roles

`member` < `editor` < `admin` < `super_admin`

| Can… | editor | admin | super_admin |
|---|---|---|---|
| Write and publish Q&A and articles, upload media, manage categories | ✓ | ✓ | ✓ |
| See users and the activity log, make someone editor or member, delete members and editors | – | ✓ | ✓ |
| Make someone **admin**, remove an admin, delete an admin | – | – | ✓ |

**super_admin can only be set manually** in the Cloudflare D1 console. No screen in the app can grant or remove it:

```sql
UPDATE profiles SET role = 'super_admin'
WHERE id = (SELECT id FROM users WHERE email = 'you@example.com');
```

## What's built

| Area | Routes |
|---|---|
| Public site | `/`, section placeholders (`/quran`, `/qa`, …) |
| Auth | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/confirm`, `/account` |
| Public content | `/qa`, `/qa/[slug]`, `/articles`, `/articles/[slug]`, `/ask` (reader questions), `/search` |
| Admin panel (editor+) | `/admin` dashboard · `/admin/questions` · `/admin/articles` (WYSIWYG editor, search, filters, bulk actions) · `/admin/media` · `/admin/categories` · `/admin/users` and `/admin/activity` (admin+) |

The editor is WYSIWYG: formatting and images appear exactly as readers see them. Content is stored as Markdown, and raw HTML is never rendered.
Emails go through Resend: staff two-step login codes and "your question was answered" need `RESEND_API_KEY`; account emails (confirm, reset, password changed) are sent by the app through Resend too. Login security (staff OTP, captcha, remember me) is described in `docs/EMAIL.md`.

## Scripts

| Command | |
|---|---|
| `npm run dev` | Next.js dev server (UI work) |
| `npm run cf:build` | Apply migrations to the local D1, then build the Worker |
| `npm run cf:preview` | Build and run the Worker locally |
| `npm run db:migrate` | Apply `migrations/` to the production D1 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:brand` | Fails if the earlier working name reappears |
