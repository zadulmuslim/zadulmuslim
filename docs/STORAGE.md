# File storage – Cloudflare R2

All files for Zadulmuslim live in **Cloudflare R2**, reached through Worker bindings (no access keys). D1 stores only metadata in the `media` table.

## The abstraction

Application code imports from **`@/lib/storage`** only:

| Function | Purpose |
|---|---|
| `initiateUpload(user, req)` | Validate + authorise, reserve a key, insert a `pending` row, return a signed upload URL |
| `completeUpload(user, id)` | Verify the object in R2 (exists, exact size, real file type by magic bytes) → `ready` |
| `uploadFromServer(user, { category, file })` | Server-side upload of small files (Server Actions) |
| `initiateReplace(user, id, req)` | Upload a new version; on completion the **same id** points to the new object and the old object is deleted |
| `deleteMedia(user, id)` | Soft-delete row → delete R2 object → delete row (FKs become `NULL`) |
| `getAccessUrl(user, id, { download })` | Public URL, or a 5-minute signed URL after an access check |
| `getMedia`, `toPublicMedia` | Safe metadata for the client |
| `cleanupStaleMedia()` | Cron: remove abandoned `pending` uploads, retry failed deletes |

Only `src/lib/storage/r2.ts` talks to R2 (bindings `MEDIA_BUCKET`, `PRIVATE_BUCKET`). It is `server-only`. Browser code uses `src/lib/storage/client-upload.ts`.

## Object keys

```
<prefix><yyyy>/<mm>/<uuid>-<ascii-slug>.<ext>
articles/2026/11/7c1e…-taqlid-keno-joruri.webp
```

| Category | Prefix | Types | Max | Default visibility | Who can upload |
|---|---|---|---|---|---|
| article-featured | `articles/` | images | 5 MB | public | editor |
| article-inline | `articles/inline/` | images | 5 MB | public | editor |
| quran | `quran/` | PDF/EPUB, images, audio | 200 MB | public | editor |
| hadith | `hadith/` | PDF/EPUB, images | 100 MB | public | editor |
| book | `books/` | PDF/EPUB, images | 200 MB | public | editor |
| lecture-thumbnail | `lectures/thumbnails/` | images | 5 MB | public | editor |
| lecture-video | `lectures/video/` | MP4, WebM | 2 GB | public | editor |
| audio | `audio/` | MP3, M4A, AAC, OGG, WAV, WebM | 300 MB | public | editor |
| document | `documents/` | PDF/EPUB | 50 MB | **private** | editor |
| profile | `profiles/` | JPEG/PNG/WebP | 2 MB | public | member |
| site-asset | `site-assets/` | images | 10 MB | public | admin |

Change these limits in `src/lib/storage/categories.ts`. SVG uploads are deliberately not allowed (script-injection risk). Uploads stream through the Worker, whose request body limit (100 MB on the Free plan, 500 MB on Paid) caps the largest single file.

## Visibility

- **public**: served permanently from `media.zadulmuslim.org` (R2 custom domain, CDN-cached).
- **authenticated**: any signed-in user gets a short-lived signed link.
- **private**: owner or editor/admin only, via a short-lived signed link.

Non-public files go to the `zadulmuslim-private` bucket, which has no public domain.

## Upload flow (browser)

```ts
import { uploadFile } from "@/lib/storage/client-upload";
const media = await uploadFile(file, { category: "article-featured", onProgress: setPct });
// media.id → save as articles.featured_media_id
```

1. `POST /api/media/uploads` with `{ category, filename, mimeType, size }`. The server validates type, extension, size and role, and returns a signed `/api/r2/put` URL.
2. The browser sends `PUT` to that URL. The Worker checks the signature, type and exact size, then streams the body into R2.
3. `POST /api/media/uploads/:id/complete`. The server checks the object's size and first bytes; a mismatch deletes the object.

Replace: `uploadFile(file, { category, replaceId })`. Delete: `DELETE /api/media/:id`. Private download: link to `/api/media/:id/download`, which redirects to a 5-minute signed `/api/r2/get` link.

## Cloudflare setup

Buckets `zadulmuslim-media` (public, custom domain `media.zadulmuslim.org`), `zadulmuslim-private` and `zadulmuslim-cache` are bound in `wrangler.jsonc`. No API tokens or CORS rules are needed, because uploads and private downloads go through the site's own origin.

## Image compression (before upload)

Every image goes through `src/lib/media/compress-image.ts` in the browser before it is uploaded, WhatsApp-style:

- rotation from phone cameras is fixed (EXIF orientation), and metadata such as GPS location is removed
- the image is resized per category (featured 1920px, inline 1600px, thumbnail 1280px, profile 512px …) and saved as WebP, with JPEG as the fallback
- quality steps down until the file fits the category's target size

A typical 8 MB / 12 MP phone photo becomes about 200–400 KB. Originals of up to 50 MB are accepted, because only the compressed file is uploaded; the server limits apply to that compressed file. GIFs (which may be animated), PDFs, audio and video are uploaded unchanged. Large audio and video stream through the Worker into R2, up to the category limits.
