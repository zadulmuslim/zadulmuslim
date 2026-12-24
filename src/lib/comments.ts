import "server-only";
import { z } from "zod";
import { unstable_cache } from "next/cache";
import { getDb } from "@/lib/db";
import { clearTag, DAY, threadTag } from "@/lib/cached";
import type { SessionUser } from "@/lib/auth/session";
import { roleAtLeast } from "@/lib/storage/categories";

export const TARGETS = ["question", "article", "hadith", "lecture"] as const;
export type TargetType = (typeof TARGETS)[number];
export const REACTIONS = ["like", "love", "care", "wow", "sad", "dua"] as const;
export type Reaction = (typeof REACTIONS)[number];

export interface CommentDTO {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  editedAt: string | null;
  hidden: boolean;
  author: { id: string; name: string; avatar: string | null; badge: string | null; headline: string | null };
  mine: boolean;
  likes: number;
  liked: boolean;
}

export interface ThreadDTO {
  comments: CommentDTO[];
  total: number;
  viewer: { id: string; canModerate: boolean } | null;
}

const BADGE: Record<string, string> = { editor: "সম্পাদক", admin: "অ্যাডমিন", super_admin: "অ্যাডমিন" };
const MAX_LOAD = 1000;

/** The target must exist and be publicly visible. */
export async function targetExists(type: TargetType, id: string): Promise<boolean> {
  const db = (await getDb());
  switch (type) {
    case "question": {
      if (!z.uuid().safeParse(id).success) return false;
      const { data } = await db.from("questions").select("id").eq("id", id).eq("status", "answered").eq("is_public", true).maybeSingle();
      return Boolean(data);
    }
    case "article": {
      if (!z.uuid().safeParse(id).success) return false;
      const { data } = await db.from("articles").select("id").eq("id", id).eq("status", "published").maybeSingle();
      return Boolean(data);
    }
    case "lecture": {
      if (!z.uuid().safeParse(id).success) return false;
      const { data } = await db.from("lectures").select("id").eq("id", id).eq("status", "published").maybeSingle();
      return Boolean(data);
    }
    case "hadith": {
      if (!/^\d{1,7}$/.test(id)) return false;
      const { data } = await db.from("hadiths").select("id").eq("id", Number(id)).maybeSingle();
      return Boolean(data);
    }
  }
}

type Row = { id: string; parent_id: string | null; author_id: string; body: string; status: string; edited_at: string | null; created_at: string };
const COLS = "id, parent_id, author_id, body, status, edited_at, created_at";

/** Display name, avatar and staff badge for a set of authors. */
async function authorsOf(ids: string[]) {
  const db = (await getDb());
  const { data: profiles } = ids.length ? await db.from("profiles").select("id, display_name, role, avatar_media_id, occupation, location").in("id", ids) : { data: [] };
  const avatarIds = (profiles ?? []).map((p) => p.avatar_media_id).filter((x): x is string => Boolean(x));
  const { data: media } = avatarIds.length ? await db.from("media").select("id, public_url").in("id", avatarIds) : { data: [] };
  const avatarOf = new Map((media ?? []).map((m) => [m.id, m.public_url]));
  return new Map(
    (profiles ?? []).map((p) => [
      p.id,
      { id: p.id, name: p.display_name?.trim() || "পাঠক", avatar: (p.avatar_media_id && avatarOf.get(p.avatar_media_id)) || null, badge: BADGE[p.role] ?? null, headline: [p.occupation, p.location].map((x) => x?.trim()).filter(Boolean).join(" · ") || null },
    ]),
  );
}

type Likes = { count: Map<string, number>; mine: Set<string> };
function toDTO(c: Row, authors: Awaited<ReturnType<typeof authorsOf>>, viewerId: string | null, likes?: Likes): CommentDTO {
  return {
    id: c.id,
    parentId: c.parent_id,
    body: c.body,
    createdAt: c.created_at,
    editedAt: c.edited_at,
    hidden: c.status === "hidden",
    author: authors.get(c.author_id) ?? { id: c.author_id, name: "পাঠক", avatar: null, badge: null, headline: null },
    mine: viewerId === c.author_id,
    likes: likes?.count.get(c.id) ?? 0,
    liked: likes?.mine.has(c.id) ?? false,
  };
}

/** Whole thread straight from the database (moderators also see hidden comments). */
async function threadFromDb(type: TargetType, id: string, viewer: SessionUser | null, canModerate: boolean): Promise<CommentDTO[]> {
  const db = (await getDb());
  let q = db.from("comments").select(COLS).eq("target_type", type).eq("target_id", id).order("created_at", { ascending: true }).limit(MAX_LOAD);
  if (!canModerate) q = q.eq("status", "visible");
  const { data: rows } = await q;
  const list = (rows ?? []) as Row[];
  const authors = await authorsOf([...new Set(list.map((c) => c.author_id))]);
  const likes: Likes = { count: new Map(), mine: new Set() };
  if (list.length) {
    const { results } = await db.d1.prepare(
      "SELECT l.comment_id AS id, COUNT(*) AS n, SUM(l.user_id = ?) AS me FROM comment_likes l JOIN comments c ON c.id = l.comment_id WHERE c.target_type = ? AND c.target_id = ? GROUP BY l.comment_id",
    ).bind(viewer?.id ?? "", type, id).all<{ id: string; n: number; me: number }>();
    for (const r of results ?? []) { likes.count.set(r.id, r.n); if (r.me) likes.mine.add(r.id); }
  }
  return list.map((c) => toDTO(c, authors, viewer?.id ?? null, likes));
}

/**
 * The public thread of a post, the same for every reader: read once from the
 * database and kept in the cache until someone comments, edits, deletes, likes
 * or a moderator acts on it (threadChanged).
 */
function publicThread(type: TargetType, id: string) {
  return unstable_cache(() => threadFromDb(type, id, null, false), ["thread", type, id], { revalidate: DAY, tags: [threadTag(type, id)] })();
}

/** Call after anything changes in a post's comments, comment likes or reactions. */
export const threadChanged = (type: string, id: string) => clearTag(threadTag(type, id));

/** Whole thread (top-level comments and replies) for one post. */
export async function loadThread(type: TargetType, id: string, viewer: SessionUser | null): Promise<ThreadDTO> {
  const canModerate = Boolean(viewer && roleAtLeast(viewer.role, "editor"));
  let comments: CommentDTO[];
  if (canModerate) {
    comments = await threadFromDb(type, id, viewer, true);
  } else {
    comments = await publicThread(type, id);
    if (viewer && comments.length) {
      // Only the reader's own likes on this post: a small indexed read.
      const { results } = await (await getDb()).d1
        .prepare("SELECT l.comment_id AS id FROM comment_likes l JOIN comments c ON c.id = l.comment_id WHERE l.user_id = ? AND c.target_type = ? AND c.target_id = ?")
        .bind(viewer.id, type, id)
        .all<{ id: string }>();
      const liked = new Set((results ?? []).map((r) => r.id));
      comments = comments.map((c) => ({ ...c, mine: c.author.id === viewer.id, liked: liked.has(c.id) }));
    }
  }
  return { comments, total: comments.length, viewer: viewer ? { id: viewer.id, canModerate } : null };
}

/** One comment as the client shows it (used right after posting). */
export async function commentDTO(row: Row, viewerId: string): Promise<CommentDTO> {
  return toDTO(row, await authorsOf([row.author_id]), viewerId);
}
export { COLS as COMMENT_COLS };

/** Reaction counts for a post: cached until someone reacts (threadChanged). */
function reactionCounts(type: TargetType, id: string) {
  return unstable_cache(async () => {
    const { results } = await (await getDb()).d1
      .prepare("SELECT kind, COUNT(*) AS n FROM post_reactions WHERE target_type = ? AND target_id = ? GROUP BY kind")
      .bind(type, id)
      .all<{ kind: Reaction; n: number }>();
    const counts: Partial<Record<Reaction, number>> = {};
    for (const r of results ?? []) counts[r.kind] = r.n;
    return counts;
  }, ["reactions", type, id], { revalidate: DAY, tags: [threadTag(type, id)] })();
}

/** Reaction counts for a post, and the viewer's own reaction (one primary-key read). */
export async function postReactions(type: TargetType, id: string, viewerId: string | null) {
  const [counts, own] = await Promise.all([
    reactionCounts(type, id),
    viewerId
      ? (await getDb()).d1.prepare("SELECT kind FROM post_reactions WHERE target_type = ? AND target_id = ? AND user_id = ?").bind(type, id, viewerId).first<{ kind: Reaction }>()
      : Promise.resolve(null),
  ]);
  return { counts, mine: own?.kind ?? null, signedIn: Boolean(viewerId) };
}

/** Collapses runs of blank lines and trims. */
export function cleanBody(s: string): string {
  return s.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
