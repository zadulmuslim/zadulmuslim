# ডাটাবেস কল কমানোর প্লেবুক (Cloudflare D1 + Next.js)

> এই ফাইলটা যেকোনো প্রজেক্টে দিয়ে বলা যাবে: "এই নিয়মে ডাটাবেস আর ক্যাশ সাজাও।"
> Zadulmuslim (zadulmuslim.org) প্রজেক্টে এই ব্যবস্থাই চালু আছে। স্ট্যাক: Next.js 16 + @opennextjs/cloudflare (Cloudflare Workers), D1, R2।
> অন্য স্ট্যাকে (Postgres/Neon, অন্য হোস্ট) নীতিগুলো একই থাকবে, শুধু টুলের নাম বদলাবে।

---

## ০. কাজ শুরুর আগে AI/ডেভেলপারের জন্য নির্দেশনা

1. প্রথমে প্রজেক্টের সব ডাটাবেস রিড খুঁজে বের করো। দেখো কোনটা প্রতি ভিজিটে চলে।
2. প্রতিটা রিডকে নিচের তিন শ্রেণির একটায় ফেলো: **স্থির**, **পরিবর্তনশীল**, **ইউজারের**।
3. প্রতিটা শ্রেণির জন্য এই ফাইলের নিয়ম প্রয়োগ করো।
4. যেখানে ডাটা বদলায়, সেখানে ক্যাশ মোছার কল যোগ করো। একটা জায়গাও বাদ দেওয়া যাবে না।
5. বিল্ড করে লোকালি পরীক্ষা করো:
   - পেজ দ্বিতীয়বার খুললে ক্যাশ HIT হচ্ছে কিনা;
   - কিছু বদলালে নতুন ডাটা সঙ্গে সঙ্গে দেখাচ্ছে কিনা।
6. ডিপ্লয়ের পর Cloudflare-এর হিসাব দেখে নিশ্চিত হও যে রিড ও রাইট কমেছে (অংশ ৯)।

---

## ১. কেন দরকার: সীমাগুলো

Cloudflare-এর ফ্রি প্ল্যানে D1-এর দৈনিক সীমা (UTC মধ্যরাতে রিসেট হয়):

| জিনিস | ফ্রি সীমা | পার হলে |
|---|---|---|
| Rows read | ৫০,০০,০০০ / দিন | সব রিড বন্ধ, সাইট ভেঙে যায় |
| Rows written | ১,০০,০০০ / দিন | সব রাইট বন্ধ |
| Workers AI | ১০,০০০ neurons / দিন | AI কল বন্ধ |
| R2 Class B (রিড) | ১ কোটি / মাস | চার্জ শুরু |

**গুরুত্বপূর্ণ:** "rows read" মানে D1 যতগুলো রো **স্ক্যান** করে, ফেরত দেওয়া রো নয়। উদাহরণ:

- `SELECT count(*) FROM hadiths`: ৩৬ হাজার রো পড়ে, ফেরত দেয় ১টা সংখ্যা।
- `ORDER BY ... LIMIT 10`: ইনডেক্স না থাকলে পুরো টেবিল পড়ে।
- `LIKE '%শব্দ%'`: সবসময় পুরো টেবিল পড়ে।
- `OFFSET 5000`: আগের ৫০০০ রোও পড়ে।

**শিক্ষা:** Zadulmuslim-এ হোম পেজ প্রতিবার খুললে হাদীসের `count(*)` চলত। শুধু এতেই একদিনে ৩৭ লাখ রো পড়া হয়ে সীমা পার হয়েছিল।

---

## ২. মূল নীতি (এক লাইনে)

> **ডাটাবেস শুধু তখনই পড়া হবে যখন ডাটা বদলেছে। বাকি সব সময় উত্তর আসবে ক্যাশ থেকে।**

এর জন্য তিনটা স্তর:

```
ভিজিটর
  │
  ▼
[১] এজ ক্যাশ (Cloudflare regional cache, প্রতিটা অঞ্চলে কপি)   ← বেশিরভাগ ভিজিট এখানেই শেষ
  │ মিস
  ▼
[২] R2 ক্যাশ (রেন্ডার করা পেজ + ক্যাশ করা ডাটা)
  │ মিস বা মুছে ফেলা হয়েছে
  ▼
[৩] D1 ডাটাবেস (শুধু প্রথমবার বা পরিবর্তনের পর একবার)
```

একটা ছোট টেবিল (`revalidations`) জানায় কোন ক্যাশ মুছে ফেলা হয়েছে। এটা প্রাইমারি কি দিয়ে খোঁজে, তাই প্রতি চেকে ১–৫টা রো পড়ে। স্থির পেজের জন্য এই চেকটাও বন্ধ রাখা হয় (অংশ ৩)।

---

## ৩. স্তর ১ ও ২: OpenNext কনফিগ

`open-next.config.ts`:

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import { withFilter } from "@opennextjs/cloudflare/overrides/tag-cache/tag-cache-filter";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

// স্থির কনটেন্টের পাথ: এগুলো কখনো revalidate হয় না, তাই এদের ট্যাগ D1-এ চেক করার দরকার নেই।
const FIXED_PATH = /^_N_T_\/(\(site\)\/)?(quran|hadith|dua|salat|hajj|sunnah|seerah|biography)(\/|$)/;
const ROOT_LAYOUT = /^_N_T_\/(\(site\)\/)?layout$/;

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  tagCache: withFilter({
    tagCache: d1NextTagCache,
    filterFn: (t) => {
      const tag = typeof t === "string" ? t : t.tag;
      return !FIXED_PATH.test(tag) && !ROOT_LAYOUT.test(tag);
    },
  }),
  queue: memoryQueue,
  enableCacheInterception: true, // ক্যাশ করা পেজ Next লোড হওয়ার আগেই পাঠায় (middleware না থাকলে)
});
```

`wrangler.jsonc`-এ এই বাইন্ডিংগুলো লাগবে:

- `NEXT_INC_CACHE_R2_BUCKET`: ক্যাশের জন্য আলাদা R2 বাকেট।
- `NEXT_TAG_CACHE_D1`: একই D1 হতে পারে।
- `WORKER_SELF_REFERENCE`।

`revalidations` টেবিল মাইগ্রেশনে রাখো:

```sql
CREATE TABLE IF NOT EXISTS revalidations (
  tag TEXT NOT NULL,
  revalidatedAt INTEGER NOT NULL,
  stale INTEGER,
  expire INTEGER DEFAULT NULL,
  UNIQUE (tag) ON CONFLICT REPLACE
);
```

**পাথ ফিল্টার যাচাই:** লোকালে পেজ খুলে `.wrangler/state/v3/r2/<cache-bucket>` ফোল্ডারে `x-next-cache-tags` খুঁজলে আসল ট্যাগ দেখা যায়। রেগুলার এক্সপ্রেশন সেই অনুযায়ী মিলিয়ে নাও।

---

## ৪. ক্যাশ হেল্পার (একটা ফাইলেই সব)

`src/lib/cached.ts`:

```ts
import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

export const HOUR = 3600;
export const DAY = 86400;
export const WEEK = 7 * DAY;

/** এডিটরের প্রকাশ করা সবকিছুর ট্যাগ */
export const CONTENT = ["content"];

export function longCache<A extends unknown[], R>(
  fn: (...args: A) => Promise<R>, key: string, seconds: number | false, tags: string[] = [],
) {
  return unstable_cache(fn, [key], { revalidate: seconds, tags });
}

/** ট্যাগ এখনই মুছে দেয়: পরের ভিজিটে একবার ডাটাবেস পড়ে ক্যাশ আবার ভরে */
export function clearTag(tag: string) {
  try { revalidateTag(tag, { expire: 0 }); } catch (e) { console.error("[cache] clear", tag, e); }
}

export const contentChanged = () => clearTag("content");
export const threadTag = (type: string, id: string) => `thread:${type}:${id}`; // একটা পোস্টের কমেন্ট, রিয়েক্ট
export const userTag = (userId: string) => `user:${userId}`;                  // একজন ইউজারের নিজের ডাটা
```

নোট:

- Next 16-এ `revalidateTag(tag, profile)`-এ দ্বিতীয় আর্গুমেন্ট বাধ্যতামূলক। তাৎক্ষণিক মোছার জন্য `{ expire: 0 }` দাও।
- `unstable_cache`-এর ফল JSON-এ সেভ হয়। তাই `Map`, `Set`, `Date` ফেরত দেওয়া যাবে না, সাধারণ object বা array দাও।
- আর্গুমেন্ট নিজে থেকেই key-র অংশ হয়। `listQuestions({page: 2})` আর `listQuestions({page: 3})` আলাদা ক্যাশে থাকে।

---

## ৫. শ্রেণি ১: স্থির কনটেন্ট

যা রিলিজ ছাড়া কখনো বদলায় না: কুরআন, হাদীস, দু'আ, নামাজ শিক্ষা, হজ, সুন্নাহ, সীরাত, জীবনী, স্থির টেক্সট পেজ।

**পেজ:**

```ts
export const revalidate = false;                              // পরের ডিপ্লয় পর্যন্ত রাখো
export async function generateStaticParams() { return []; }   // প্রথম ভিজিটে তৈরি, তারপর ক্যাশ
```

- `generateStaticParams` না থাকলে `[slug]` ধরনের রুট প্রতি রিকোয়েস্টে রেন্ডার হয় (বিল্ড আউটপুটে `ƒ` দেখায়)। থাকলে `●` হয়, মানে ক্যাশ হয়।
- যে পেজ `searchParams` পড়ে (যেমন `?page=2`), সেটা ডায়নামিকই থাকে। তখন পেজের ভেতরের ডাটা ফাংশন ক্যাশ করো:

```ts
export const chapterHadiths = longCache(chapterHadithsUncached, "hb-chapter-page", WEEK);
```

**সংখ্যা গোনা (`count(*)`) নিষিদ্ধ:**

- কুরআনের আয়াত ৬২৩৬, সূরা ১১৪: কোডে ধ্রুবক হিসেবে রাখো।
- প্রতিটা বইয়ের হাদীস সংখ্যা ডাটা ফাইলে বা মেটা টেবিলে আগে থেকে রাখো।
- অধ্যায়ের হাদীস সংখ্যা অধ্যায় টেবিলের `count` কলামে রাখো, `count(*)` চালিও না।

**তালিকা** (সূরা তালিকা, ক্যাটাগরি, অধ্যায়): `longCache(..., WEEK)`।

---

## ৬. শ্রেণি ২: পরিবর্তনশীল কনটেন্ট (এডিটর বদলায়)

প্রশ্নোত্তর, প্রবন্ধ, লেকচার, বই, ক্যাটাগরি, হোম ফিড, হোম পেজের পরিসংখ্যান, নোটিফিকেশন বেল।

**পড়া:** প্রতিটা ফাংশন `CONTENT` ট্যাগ দিয়ে মোড়াও। সেফটি নেট হিসেবে দিনে একবার নিজে থেকে নতুন হবে।

```ts
async function listQuestionsDb(opts) { /* D1 query */ }
export const listQuestions = longCache(listQuestionsDb, "listQuestions", DAY, CONTENT);
```

**ডিটেইল পেজ:**

```ts
export const revalidate = false;
export async function generateStaticParams() { return []; }
```

**বদলানো:** প্রতিটা অ্যাডমিন অ্যাকশনে (প্রকাশ, এডিট, আনপাবলিশ, মুছে ফেলা, বাল্ক অ্যাকশন, ক্যাটাগরি বদল) দুটো কাজ করো:

```ts
revalidatePath("/qa");
revalidatePath(`/qa/${slug}`);
revalidatePath("/");
contentChanged();            // তালিকা, পরিসংখ্যান, নোটিফিকেশন সব নতুন হবে
```

**নিয়ম:** ডাটা বদলায় এমন প্রতিটা জায়গায় `grep` করে নিশ্চিত হও যে `contentChanged()` আছে। একটা বাদ পড়লে সাইট পুরনো ডাটা দেখাবে।

**হোম পেজ:**

- `revalidate = 3600`। রেন্ডার সস্তা, কারণ সব ডাটা ক্যাশ থেকে আসে।
- ঘণ্টায় একবার রাখার একটাই কারণ: "আজকের আমল" যেন মধ্যরাতের পর বদলায়।
- দিনভিত্তিক ডাটা দিনের নম্বর key দিয়ে ক্যাশ করো:

```ts
const cachedAmal = longCache(async (day: number) => dailyAmalFor(day), "daily-amal", WEEK);
export const getDailyAmal = (d = new Date()) => cachedAmal(Math.floor((d.getTime() + 6 * 3600_000) / 86400_000)); // ঢাকা সময়
```

**API রুট:** নোটিফিকেশনের মতো সবার জন্য একই উত্তর হলে ভেতরের কোয়েরি `longCache(..., DAY, CONTENT)` দিয়ে মোড়াও।

---

## ৭. শ্রেণি ৩: ইউজারের কনটেন্ট

কমেন্ট, কমেন্ট লাইক, রিয়েক্ট, বুকমার্ক, সেটিংস, ইউজারের পোস্ট।

**মূল কৌশল:** "সবার জন্য একই" অংশ আর "শুধু এই ইউজারের" অংশ আলাদা করো।

**ক) পোস্টের আলোচনা** (কমেন্ট, প্রতিটা কমেন্টের লাইক সংখ্যা, রিয়েক্ট সংখ্যা):

```ts
function publicThread(type, id) {
  return unstable_cache(() => threadFromDb(type, id, null), ["thread", type, id],
    { revalidate: DAY, tags: [threadTag(type, id)] })();
}
```

- সবাই একই ক্যাশ কপি পায়।
- লগইন করা ইউজারের জন্য শুধু তার নিজের লাইক বা রিয়েক্ট আলাদা ছোট কোয়েরিতে পড়ো। ইনডেক্স বা প্রাইমারি কি থেকে পড়লে ১–কয়েকটা রো লাগে:

```sql
SELECT kind FROM post_reactions WHERE target_type = ? AND target_id = ? AND user_id = ?;  -- PK
SELECT l.comment_id FROM comment_likes l JOIN comments c ON c.id = l.comment_id
 WHERE l.user_id = ? AND c.target_type = ? AND c.target_id = ?;                          -- user index
```

- `mine` (নিজের কমেন্ট কিনা) ক্যাশ করা ডাটা থেকেই বের করো: `c.author.id === viewer.id`।
- মডারেটর লুকানো কমেন্টও দেখে, তাই তার জন্য ক্যাশ বাদ দিয়ে সরাসরি পড়ো। মডারেটর অল্প কয়েকজন, সমস্যা নেই।

**খ) ক্যাশ মোছা:** নিচের প্রতিটা কাজের পর `clearTag(threadTag(type, id))` ডাকো:

- কমেন্ট তৈরি, এডিট বা মুছে ফেলা;
- কমেন্টে লাইক বা আনলাইক;
- রিয়েক্ট বা আনরিয়েক্ট;
- অ্যাডমিন বা মডারেটরের লুকানো, দেখানো বা মুছে ফেলা।

কমেন্ট id দিয়ে কাজ হলে সেই কমেন্টের `target_type, target_id` একই কোয়েরিতে পড়ে নাও।

**গ) প্রতি-ইউজারের ডাটা** (বুকমার্ক, সেটিংস):

```ts
unstable_cache(() => readBookmarks(user.id, kind), ["bookmarks", user.id, kind],
  { revalidate: DAY, tags: [userTag(user.id)] })();
// POST-এ লেখার পর: clearTag(userTag(user.id));
```

**ঘ) যা ক্যাশ করবে না:**

- সেশন বা লগইন যাচাই: নিরাপত্তার জন্য প্রতিবার পড়ো। এটা প্রাইমারি কি থেকে ১–২টা রো পড়ে।
- রেট লিমিট।
- অ্যাডমিন প্যানেল।
- পেমেন্ট বা গোপন ডাটা।
- রেসপন্সে `Cache-Control: private, no-store` রাখো, যাতে ব্রাউজার বা CDN একজনের ডাটা আরেকজনকে না দেখায়।

**ঙ) কাঠামো:** পাবলিক পেজ কখনো `cookies()` পড়বে না। ইউজার কে, সেটা ব্রাউজার থেকে `/api/me` দিয়ে জানো। না হলে পুরো পেজ ডায়নামিক হয়ে ক্যাশ ভেঙে যায়।

---

## ৮. কোয়েরি লেখার নিয়ম

1. **`count(*)` পুরো টেবিলে কখনো প্রতি রিকোয়েস্টে চালাবে না।** দরকার হলে ক্যাশ করো, বা কাউন্টার কলাম রাখো।
2. **প্রতিটা `WHERE` আর `ORDER BY`-এর জন্য ইনডেক্স রাখো।** যেমন `(status, published_at DESC)`, `(target_type, target_id)`, `(user_id)`।
3. **`LIKE '%..%'` সার্চ পুরো টেবিল পড়ে।** FTS5 টেবিল ব্যবহার করো, আর ফল অন্তত ১ ঘণ্টা ক্যাশ করো।
4. **বড় `OFFSET` এড়াও।** বড় তালিকায় `WHERE id > ? LIMIT n` (cursor) ব্যবহার করো।
5. **`SELECT *` না।** যে কলাম লাগবে শুধু সেটা পড়ো।
6. **সব রো এনে কোডে গোনা না।** যেমন সব রিয়েক্ট এনে লুপে গোনা। বদলে `GROUP BY` ব্যবহার করো।
7. **প্রতিটা ইনডেক্স প্রতিটা রাইটে একটা বাড়তি রো লেখে।** অব্যবহৃত ইনডেক্স মুছে ফেলো, এতে রাইট সীমা বাঁচে।
8. **AI বা চ্যাটবট:**
   - প্রতি প্রশ্নে সার্চ কম রাখো (সর্বোচ্চ ২–৩ কীওয়ার্ড, ভারী টেবিল শুধু প্রথমটায়)।
   - প্রতি ইউজার এবং মোট দৈনিক সীমা রাখো।

---

## ৯. বিল্ড ও ডিপ্লয়ের ফাঁদ (সবচেয়ে বিপজ্জনক)

**ক) সিড বা ইমপোর্ট স্ক্রিপ্ট:**

- Zadulmuslim-এ ডাটাবেস পড়া বন্ধ থাকায় "আগে সিড হয়েছে কিনা" চেকটা ব্যর্থ হয়েছিল। স্ক্রিপ্ট সেটাকে "সিড হয়নি" ধরে নিয়ে প্রতি বিল্ডে ৩৬ হাজার হাদীস নতুন করে লিখেছে। একদিনে ৩.৭৫ লাখ রো লেখা হয়, রাইট সীমাও শেষ।
- **নিয়ম:** চেক ব্যর্থ হলে "অজানা" ধরো এবং **স্কিপ করো**। শুধু নিশ্চিতভাবে "নেই" বা "পুরনো ভার্সন" হলে লেখো।

```js
function seededVersion() {
  try { return readVersion() ?? null; }                       // null = পড়া গেছে, কিন্তু সিড নেই
  catch (e) { return /no such table/i.test(msg(e)) ? null : undefined; } // undefined = জানা নেই
}
const have = seededVersion();
if (have === undefined) { console.log("skip: version unknown"); process.exit(0); }
if (have === SEED_VERSION) process.exit(0);
```

- সিড শেষ হলে একবারে ভার্সন লেখো, আর মাঝপথে ব্যর্থ হলে ডিপ্লয় আটকাবে না।

**খ) CI মাইগ্রেশন:** D1-এর দৈনিক সীমায় মাইগ্রেশন চেকও আটকায়। তখন শুধু কোডের আপডেটও ডিপ্লয় হয় না। এরর কোড `7500` বা "limit" পেলে মাইগ্রেশন স্কিপ করে বিল্ড চালিয়ে যাও। মাইগ্রেশন পরের বিল্ডে চলবে।

**গ) বিল্ডের সময় প্রিরেন্ডার:** বিল্ডের সময় যেন রিমোট ডাটাবেস না পড়ে। লোকাল D1 কপি থেকে প্রিরেন্ডার করো (`NEXT_DEV_WRANGLER_ENV=build` আর আলাদা wrangler env)।

**ঘ) ডিপ্লয় মানে নতুন ক্যাশ:** প্রতিটা ডিপ্লয়ে ক্যাশ নতুন BUILD_ID পায়, তাই প্রতিটা পেজ বা ডাটা একবার করে আবার পড়া হয়। দিনে অনেকবার ডিপ্লয় করলে এটা মাথায় রাখো।

---

## ১০. ডাটাবেস বন্ধ থাকলে আচরণ

- ডাটাবেস লেয়ারে সীমা বা আউটেজ এরর (`exceeded`, `7500`, `overloaded`, `Network connection lost`) পেলে রিডে **এরর ছুড়ে দাও**, "খালি ফল" ফেরত দিও না। খালি ফল দিলে সব পেজ ভুয়া ৪০৪ দেখায়।
- বাংলায় নিজস্ব এরর পেজ বানাও:
  - সাইটের ভেতরের পেজের জন্য `app/(site)/error.tsx`;
  - বাকি সব পেজের জন্য `app/error.tsx`;
  - রুট লেআউটও ব্যর্থ হলে `app/global-error.tsx`।
- সাইটের লেআউটের ভেতরে নিজস্ব `not-found.tsx` রাখো, যাতে ৪০৪ পেজে হেডার ও ফুটার দুইবার না আসে।
- Next এরর হওয়া পেজ ক্যাশ করে না, তাই ডাটাবেস ফিরলে সব নিজে থেকে ঠিক হয়।

---

## ১১. পর্যবেক্ষণ: কোন কোয়েরি কত পড়ছে

Cloudflare GraphQL (`POST /client/v4/graphql`):

```graphql
query {
  viewer { accounts(filter: { accountTag: "<ACCOUNT_ID>" }) {
    d1QueriesAdaptiveGroups(limit: 20, filter: { date_geq: "2026-12-24" }, orderBy: [sum_rowsRead_DESC]) {
      sum { rowsRead rowsWritten } count dimensions { query }
    }
    d1AnalyticsAdaptiveGroups(limit: 50, filter: { date_geq: "2026-12-20" }) {
      sum { rowsRead rowsWritten } dimensions { date databaseId }
    }
  } }
}
```

- `sum_rowsWritten_DESC` দিয়ে সাজালে সবচেয়ে বেশি লেখা কোয়েরি দেখা যায়।
- `d1AnalyticsAdaptiveGroups` দেখায় কোন ডাটাবেস কত পড়ছে বা লিখছে। ফাইল ইমপোর্টের লেখা কোয়েরি তালিকায় আসে না, কিন্তু এখানে আসে।
- নতুন ফিচার যোগের পর একদিন পর এটা দেখে নাও।

---

## ১২. চেকলিস্ট (প্রতিটা প্রজেক্টে)

- [ ] OpenNext: regional cache + R2 + D1 tag cache + স্থির পাথের ফিল্টার + cache interception
- [ ] `src/lib/cached.ts` হেল্পার
- [ ] স্থির পেজে `revalidate = false` + `generateStaticParams() { return [] }`
- [ ] কোথাও প্রতি-রিকোয়েস্ট `count(*)`, `LIKE '%..%'` বা বড় `OFFSET` নেই
- [ ] পরিবর্তনশীল ডাটার ফাংশন `longCache(..., DAY, CONTENT)`
- [ ] প্রতিটা অ্যাডমিন অ্যাকশনে `revalidatePath` + `contentChanged()`
- [ ] কমেন্ট ও রিয়েক্ট: পোস্টপ্রতি পাবলিক ক্যাশ + ইউজারের নিজের অংশ ছোট কোয়েরিতে + প্রতিটা পরিবর্তনে `threadChanged`
- [ ] বুকমার্ক ও সেটিংস: `userTag` দিয়ে ক্যাশ, লেখার পর মোছা
- [ ] পাবলিক পেজে `cookies()` নেই; ইউজার তথ্য `/api/me` থেকে
- [ ] দরকারি সব ইনডেক্স আছে, অব্যবহৃত ইনডেক্স নেই
- [ ] সিড স্ক্রিপ্ট "অজানা" অবস্থায় স্কিপ করে
- [ ] CI মাইগ্রেশন সীমার এররে ডিপ্লয় আটকায় না
- [ ] ডাটাবেস বন্ধ থাকলে এরর পেজ দেখায়, ভুয়া ৪০৪ নয়
- [ ] বিল্ড আউটপুটে কনটেন্ট পেজগুলো `●` বা `○`, অপ্রয়োজনীয় `ƒ` নেই
- [ ] লোকাল টেস্ট: দ্বিতীয় ভিজিটে `x-opennext-cache: HIT`; কমেন্ট, রিয়েক্ট, বুকমার্ক বা প্রকাশের পর সঙ্গে সঙ্গে নতুন ডাটা
- [ ] ডিপ্লয়ের পরদিন GraphQL দিয়ে রিড ও রাইট যাচাই
