# Zadulmuslim (যাদুল মুসলিম) – Architecture

> **ইসলামী জ্ঞানের আলোয় জীবনের পাথেয়**
> Associated platforms: ফিকহ লাইট, হিদায়াহ হাব

## Stack

Only three services are used: **Cloudflare**, **Resend** and **GitHub**.

| Layer | Technology | Responsibility |
|---|---|---|
| Framework | **Next.js 16** (App Router) + **TypeScript** | Pages, Route Handlers, Server Actions |
| UI | **Tailwind CSS v4** + **shadcn/ui** (lucide icons), Noto Serif Bengali | Bengali-first UI, tokens in `globals.css` |
| Hosting | **Cloudflare Workers** via `@opennextjs/cloudflare` | App, daily cron (`worker.ts`) |
| Database | **Cloudflare D1** (`DB`) | All relational data, sessions, rate limits, page-cache tags |
| Auth | Own auth on D1 (`src/lib/auth/core.ts`) | Passwords, sessions, Google sign-in, staff email codes |
| Files | **Cloudflare R2** (bindings) | Every binary file; public files on `media.zadulmuslim.org` |
| Page cache | R2 `zadulmuslim-cache` + D1 `revalidations` | Incremental static regeneration |
| Email | **Resend** | Account emails, staff login codes, reader notifications |
| Source & deploy | **GitHub** → Cloudflare Workers Builds | Every merge to `main` builds and deploys |

Deployment, bindings and secrets: [CLOUDFLARE.md](CLOUDFLARE.md). Files: [STORAGE.md](STORAGE.md). Email and login security: [EMAIL.md](EMAIL.md).

## Request flow

```
Browser ──► Cloudflare Worker (Next.js via OpenNext)
              ├─ Server Components ... read D1 through src/lib/db (PostgREST-style builder)
              ├─ cached pages ........ R2 incremental cache, invalidated with revalidatePath()
              ├─ /api/media/* ........ permission check → src/lib/storage → R2 + `media` table
              ├─ /api/r2/put|get ..... signed same-origin upload / private download
              └─ Server Actions ...... forms, admin edits, small uploads

Browser ──GET──► media.zadulmuslim.org (R2 custom domain, CDN-cached public files)
Worker cron (daily) ──► /api/cron/cleanup-media
```

## Branding

All brand strings come from `src/config/site.ts` (`nameBn`, `name`, `tagline`, `associatedPlatforms`).
`npm run check:brand` fails if the earlier working name, or any reference to the old database or hosting services, appears in the repository.

## Directory map

```
src/
  app/
    (site)/…                        public site: home feed, Quran, hadith, Q&A, articles, tools, account, auth pages
    admin/…                         admin panel (own layout, role-guarded)
    actions/                        Server Actions (auth, account, admin/*)
    api/                            media, r2, captcha, comments, reactions, search, me, cron
    auth/confirm                    email-link landing (confirm, reset, email change)
  components/                       ui/, layout/, home/feed/, admin/, auth/, content/, comments/ …
  config/site.ts                    brand + navigation
  lib/
    db/                             D1 query builder, schema metadata, row types
    auth/                           sessions, guards, staff codes, permissions
    storage/                        R2 storage service (see STORAGE.md)
    home-feed.ts, content.ts, quran.ts, hadith.ts, search.ts …
migrations/                         D1 schema and imported content (applied on deploy)
worker.ts                           Worker entry: request handler + daily cron
wrangler.jsonc                      bindings, variables, cron schedule
```

## Data model (summary)

- `users` (email, password hash, Google id) and `sessions` (hashed tokens); `profiles` holds name, role and profile fields.
- `media` – one row per R2 object (bucket, key, public URL, type, size, visibility, status, owner).
- `articles` (+ `article_categories`), `questions` (+ `question_categories`), `lectures`, `books` reference `media.id`, never raw URLs.
- `quran_surahs`, `quran_ayahs`, `hadiths`, `hadith_categories`, `hadith_category_map`.
- `comments`, `comment_reports`, `post_reactions`, `contact_messages`, `audit_log`.

## Roles & access

| Action | member | editor | admin | super_admin |
|---|---|---|---|---|
| Read published content, comment, react | ✓ | ✓ | ✓ | ✓ |
| Write Q&A and articles, upload media, moderate comments | – | ✓ | ✓ | ✓ |
| See users and activity, make editors | – | – | ✓ | ✓ |
| Make or remove admins | – | – | – | ✓ |

`super_admin` is set only by hand in the D1 console; no screen can grant or remove it.

## Security notes

- Every admin page is guarded on the server (`requireStaff`); every Server Action and API route re-checks the role and ownership before writing.
- Staff sessions need a second step (email code) before admin access.
- Post-login redirects accept only same-site relative paths (`safeNextPath`).
- Uploads are checked by size and magic bytes; private files are served only through short-lived signed links.
