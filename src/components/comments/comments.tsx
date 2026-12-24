"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useViewer, Avatar } from "@/components/layout/viewer";
import { useDialog } from "@/components/ui/dialogs";
import { ChevronDown, MessageSquareReply, MoreHorizontal } from "lucide-react";
import { ReactionBadge } from "@/components/comments/reaction-icons";
import { ReportDialog } from "@/components/content/report-dialog";

const COMMENT_REASONS = [
  { value: "offensive", label: "অশালীন বা আপত্তিকর", hint: "গালি, কটূক্তি বা অসম্মানজনক কথা" },
  { value: "wrong", label: "বিভ্রান্তিকর বা ভুল তথ্য", hint: "দ্বীনের নামে ভুল কথা" },
  { value: "spam", label: "স্প্যাম বা বিজ্ঞাপন", hint: "অপ্রাসঙ্গিক লিংক বা প্রচার" },
  { value: "other", label: "অন্য কিছু" },
];
import { cn, toBnDigits } from "@/lib/utils";

type TargetType = "question" | "article" | "hadith" | "lecture";

interface CommentDTO {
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
interface Thread { comments: CommentDTO[]; total: number; viewer: { id: string; canModerate: boolean } | null }

type Post = (payload: Record<string, unknown>, optimistic?: (t: Thread) => Thread) => Promise<boolean>;
type Sort = "relevant" | "newest" | "oldest";
const PAGE = 10;

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "এইমাত্র";
  const m = s / 60, h = m / 60, d = h / 24;
  if (m < 60) return `${toBnDigits(Math.floor(m))} মি.`;
  if (h < 24) return `${toBnDigits(Math.floor(h))} ঘ.`;
  if (d < 7) return `${toBnDigits(Math.floor(d))} দিন`;
  if (d < 52 * 7) return `${toBnDigits(Math.floor(d / 7))} সপ্তাহ`;
  return `${toBnDigits(Math.floor(d / 365))} বছর`;
}

/** Plain text with clickable links and @mentions in bold. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+|@[^\s@]{2,40}(?:\s[^\s@]{2,20})?(?=\s|$))/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="nofollow noopener noreferrer ugc" className="break-all text-primary underline">{p}</a>
        ) : p.startsWith("@") && i % 2 === 1 ? (
          <span key={i} className="font-semibold text-primary">{p}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function PersonAvatar({ name, url, size = 36 }: { name: string; url: string | null; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {name.trim().charAt(0) || "?"}
    </span>
  );
}

export function Comments({ type, id, title = "মন্তব্য", bare = false }: { type: TargetType; id: string | number; title?: string; bare?: boolean }) {
  const targetId = String(id);
  const viewer = useViewer();
  const dialog = useDialog();
  const pathname = usePathname();
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("relevant");
  const [shown, setShown] = useState(PAGE);
  const [replyTo, setReplyTo] = useState<{ rootId: string; mention: string; key: number } | null>(null);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?type=${type}&id=${encodeURIComponent(targetId)}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setThread(await res.json());
      setError(null);
    } catch {
      setError("মন্তব্য লোড করা যায়নি।");
    }
  }, [type, targetId]);

  // Load once the reader scrolls near the section (keeps pages light).
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || loaded.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !loaded.current) {
        loaded.current = true;
        void load();
        io.disconnect();
      }
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [load]);

  // Deep link (#comment-<id>): load right away, open its thread, scroll to it and highlight it.
  const [focusId, setFocusId] = useState<string | null>(null);
  const [openRoots, setOpenRoots] = useState<Set<string>>(new Set());
  useEffect(() => {
    const m = window.location.hash.match(/^#comment-([0-9a-f-]{36})$/);
    if (!m) return;
    setFocusId(m[1]!);
    if (!loaded.current) {
      loaded.current = true;
      void load();
    }
  }, [load]);
  useEffect(() => {
    if (!focusId || !thread) return;
    const target = thread.comments.find((c) => c.id === focusId);
    if (!target) return;
    const rootId = target.parentId ?? target.id;
    if (target.parentId) setOpenRoots((s) => new Set(s).add(rootId));
    const idx = roots.findIndex((r) => r.id === rootId);
    if (idx >= shown) setShown(idx + 1);
    const t = setTimeout(() => {
      document.getElementById(`comment-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    const clear = setTimeout(() => setFocusId(null), 3500);
    return () => { clearTimeout(t); clearTimeout(clear); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, thread]);

  // Refresh once sign-in state is known (to get "mine").
  useEffect(() => {
    if (loaded.current && viewer.status !== "loading") void load();
  }, [viewer.status, load]);

  /** Applies the change locally first, then confirms with the server (reverts on failure). */
  const post: Post = useCallback(async (payload, optimistic) => {
    let before: Thread | null = null;
    if (optimistic) setThread((t) => { before = t; return t ? optimistic(t) : t; });
    try {
      const res = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "আবার চেষ্টা করুন।");
      if (data.comment) setThread((t) => (t ? { ...t, comments: [...t.comments, data.comment], total: t.total + 1 } : t));
      else if (data.message) void dialog.alert({ title: "ধন্যবাদ", message: data.message });
      return true;
    } catch (e) {
      if (optimistic && before) setThread(before);
      await dialog.alert({ title: "সম্ভব হয়নি", message: e instanceof Error ? e.message : "আবার চেষ্টা করুন।" });
      return false;
    }
  }, [dialog]);

  const { roots, replies } = useMemo(() => {
    const list = thread?.comments ?? [];
    const replies = new Map<string, CommentDTO[]>();
    const roots: CommentDTO[] = [];
    for (const c of list) {
      if (c.parentId) replies.set(c.parentId, [...(replies.get(c.parentId) ?? []), c]);
      else roots.push(c);
    }
    const score = (c: CommentDTO) => (replies.get(c.id)?.length ?? 0) * 3 + new Date(c.createdAt).getTime() / 3.6e9;
    roots.sort((a, b) =>
      sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : sort === "newest" ? b.createdAt.localeCompare(a.createdAt) : score(b) - score(a),
    );
    return { roots, replies };
  }, [thread, sort]);

  const signedIn = viewer.status === "signed-in";
  const total = thread?.total ?? 0;

  return (
    <section ref={sectionRef} id="comments" className={cn("scroll-mt-24", bare ? "px-4 py-5 sm:px-6" : "mt-10 rounded-xl border border-border bg-card p-4 sm:p-6")}>
      <h2 className="mb-4 text-lg font-bold text-[#0d3550]">
        {title} {thread && <span className="font-semibold text-muted-foreground">({toBnDigits(total)})</span>}
      </h2>

      {signedIn ? (
        <Composer
          avatar={<Avatar viewer={viewer} size={40} />}
          placeholder="মন্তব্য যোগ করুন…"
          onSubmit={(body) => post({ action: "create", type, id: targetId, body })}
        />
      ) : viewer.status === "anonymous" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e1ebf2] bg-[#f6f9fb] px-4 py-3 text-sm">
          <span className="text-foreground">মন্তব্য করতে লগইন করুন।</span>
          <div className="flex gap-2">
            <Link href={`/login?next=${encodeURIComponent(pathname + "#comments")}`} className="rounded-full bg-primary px-4 py-1.5 font-semibold text-white hover:bg-primary/90">লগইন</Link>
            <Link href={`/signup?next=${encodeURIComponent(pathname + "#comments")}`} className="rounded-full border border-primary px-4 py-1.5 font-semibold text-primary hover:bg-primary/5">নিবন্ধন</Link>
          </div>
        </div>
      ) : null}

      {roots.length > 1 && <SortMenu sort={sort} setSort={setSort} />}
      <p className="mt-2.5 pl-[52px] text-xs text-muted-foreground">শালীন ও প্রাসঙ্গিক মন্তব্য করুন। শরঈ প্রশ্ন থাকলে <Link href="/ask" className="text-primary underline">আলেমদের কাছে প্রশ্ন করুন</Link>।</p>

      <div className="mt-5 space-y-4">
        {!thread && !error && <Skeleton />}
        {error && (
          <p className="text-sm text-muted-foreground">
            {error} <button onClick={() => void load()} className="text-primary underline">আবার চেষ্টা করুন</button>
          </p>
        )}
        {thread && roots.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনিই করুন।</p>}

        {roots.slice(0, shown).map((c) => (
          <div key={c.id}>
            <CommentItem
              c={c}
              thread={thread!}
              signedIn={signedIn}
              post={post}
              focused={focusId === c.id}
              onReply={() => setReplyTo({ rootId: c.id, mention: "", key: Date.now() })}
            />
            <Replies
              list={replies.get(c.id) ?? []}
              thread={thread!}
              signedIn={signedIn}
              post={post}
              onReply={(name) => setReplyTo({ rootId: c.id, mention: name, key: Date.now() })}
              forceOpen={replyTo?.rootId === c.id || openRoots.has(c.id)}
              focusId={focusId}
            />
            {signedIn && replyTo?.rootId === c.id && (
              <div className="ml-[52px] mt-3">
                <Composer
                  key={replyTo.key}
                  autoFocus
                  small
                  initial={replyTo.mention ? `@${replyTo.mention} ` : ""}
                  avatar={<Avatar viewer={viewer} size={32} />}
                  placeholder={`${c.author.name}-কে উত্তর দিন…`}
                  onCancel={() => setReplyTo(null)}
                  onSubmit={async (body) => {
                    const ok = await post({ action: "create", type, id: targetId, parentId: c.id, body });
                    if (ok) setReplyTo(null);
                    return ok;
                  }}
                />
              </div>
            )}
          </div>
        ))}

        {roots.length > shown && (
          <button onClick={() => setShown((n) => n + PAGE)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
            <MessageSquareReply className="size-4" aria-hidden />আরও মন্তব্য দেখুন ({toBnDigits(roots.length - shown)})
          </button>
        )}
      </div>
    </section>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="size-9 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-16 w-3/4 animate-pulse rounded-lg bg-muted/70" />
            <div className="h-3 w-32 animate-pulse rounded bg-muted/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Composer({
  avatar, placeholder, onSubmit, onCancel, initial = "", autoFocus, small,
}: {
  avatar: React.ReactNode; placeholder: string; onSubmit: (body: string) => Promise<boolean>; onCancel?: () => void;
  initial?: string; autoFocus?: boolean; small?: boolean;
}) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [text]);
  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
      ref.current.setSelectionRange(ref.current.value.length, ref.current.value.length);
    }
  }, [autoFocus]);

  const submit = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const ok = await onSubmit(text);
    setBusy(false);
    if (ok) setText("");
  };

  const [focused, setFocused] = useState(false);
  const open = focused || Boolean(text.trim()) || Boolean(onCancel);
  return (
    <div className="flex items-start gap-3">
      {avatar}
      <div className="min-w-0 flex-1">
        <div className={cn("border border-[#c9d3da] bg-white transition-[border-radius,box-shadow] focus-within:border-[#0d3550] focus-within:shadow-[0_0_0_1px_#0d3550]", open && text.includes("\n") ? "rounded-2xl" : "rounded-[22px]", small ? "px-3.5 py-1.5" : "px-4 py-2")}>
          <textarea
            ref={ref}
            rows={1}
            value={text}
            maxLength={3000}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void submit(); }
              if (e.key === "Escape" && onCancel) onCancel();
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            className="block w-full resize-none overflow-hidden bg-transparent py-0.5 text-[15px] leading-relaxed text-foreground placeholder:text-[#5f6b73] focus:outline-none"
          />
        </div>
        {open && (
          <div className="mt-2 flex items-center justify-end gap-2">
            {text.length > 2500 && <span className="mr-auto text-xs text-muted-foreground">{toBnDigits(3000 - text.length)} অক্ষর বাকি</span>}
            {onCancel && <button type="button" onClick={onCancel} className="rounded-full px-3.5 py-1 text-sm font-semibold text-muted-foreground hover:bg-muted">বাতিল</button>}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void submit()}
              disabled={!text.trim() || busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white transition hover:bg-[#094e72] disabled:bg-[#c9d3da] disabled:text-white"
              title="Ctrl+Enter"
            >
              {busy && <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {small ? "উত্তর দিন" : "মন্তব্য করুন"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SortMenu({ sort, setSort }: { sort: Sort; setSort: (s: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const LABEL: Record<Sort, [string, string]> = { relevant: ["সবচেয়ে প্রাসঙ্গিক", "আলোচিত মন্তব্য আগে"], newest: ["সবচেয়ে নতুন", "সব মন্তব্য, নতুনগুলো আগে"], oldest: ["সবচেয়ে পুরনো", "যে ক্রমে মন্তব্য এসেছে"] };
  return (
    <div ref={ref} className="relative mt-4">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[13.5px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
        {LABEL[sort][0]}<ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-20 mt-1 w-64 overflow-hidden rounded-xl bg-card py-1 shadow-[0_2px_12px_rgba(0,0,0,0.14)] ring-1 ring-border">
          {(Object.keys(LABEL) as Sort[]).map((k) => (
            <button key={k} role="menuitemradio" aria-checked={sort === k} onClick={() => { setSort(k); setOpen(false); }} className={cn("block w-full px-4 py-2 text-left hover:bg-muted", sort === k && "bg-[#e7f3fa]")}>
              <span className="block text-sm font-semibold text-foreground">{LABEL[k][0]}</span>
              <span className="block text-xs text-muted-foreground">{LABEL[k][1]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Replies({
  list, thread, signedIn, post, onReply, forceOpen, focusId,
}: {
  list: CommentDTO[]; thread: Thread; signedIn: boolean; post: Post;
  onReply: (name: string) => void; forceOpen: boolean; focusId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  const visible = open || forceOpen ? list : [];
  return (
    <div className="ml-[52px] mt-3 space-y-3">
      {visible.map((r) => (
        <CommentItem key={r.id} c={r} thread={thread} signedIn={signedIn} post={post} small focused={focusId === r.id} onReply={() => onReply(r.author.name)} />
      ))}
      {!(open || forceOpen) && (
        <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full px-2 py-1 text-[13.5px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
          <PersonAvatar name={list[list.length - 1]!.author.name} url={list[list.length - 1]!.author.avatar} size={24} />
          {list.length === 1 ? `${list[0]!.author.name}-এর উত্তর দেখুন` : `${toBnDigits(list.length)}টি উত্তর দেখুন`}
        </button>
      )}
    </div>
  );
}

function CommentItem({
  c, thread, signedIn, post, onReply, small, focused,
}: {
  c: CommentDTO; thread: Thread; signedIn: boolean; post: Post; onReply: () => void; small?: boolean; focused?: boolean;
}) {
  const dialog = useDialog();
  const pathname = usePathname();
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reporting, setReporting] = useState(false);
  const canModerate = Boolean(thread.viewer?.canModerate);
  const long = c.body.length > 420 && !expanded;

  // Local edits so the UI responds instantly.
  const without = (t: Thread): Thread => {
    const gone = new Set([c.id, ...t.comments.filter((x) => x.parentId === c.id).map((x) => x.id)]);
    const comments = t.comments.filter((x) => !gone.has(x.id));
    return { ...t, comments, total: comments.length };
  };
  const patch = (fields: Partial<CommentDTO>) => (t: Thread): Thread => ({ ...t, comments: t.comments.map((x) => (x.id === c.id ? { ...x, ...fields } : x)) });

  const remove = async () => {
    if (await dialog.confirm({ title: "মন্তব্য মুছবেন?", message: "মন্তব্য ও এর সব উত্তর স্থায়ীভাবে মুছে যাবে।", tone: "danger", confirmText: "মুছে ফেলুন" })) {
      await post({ action: "delete", commentId: c.id }, without);
    }
  };
  const report = async () => {
    if (!signedIn) {
      if (await dialog.confirm({ title: "লগইন প্রয়োজন", message: "মন্তব্য রিপোর্ট করতে লগইন করুন।", confirmText: "লগইন করুন" })) {
        window.location.href = `/login?next=${encodeURIComponent(pathname + "#comments")}`;
      }
      return;
    }
    setReporting(true);
  };

  const menu = [
    ...(c.mine ? [{ label: "সম্পাদনা করুন", onClick: () => setEditing(true) }] : []),
    ...(!c.mine ? [{ label: "রিপোর্ট করুন", onClick: report }] : []),
    ...(canModerate ? [{ label: c.hidden ? "আবার দেখান" : "লুকিয়ে রাখুন", onClick: () => void post({ action: "moderate", commentId: c.id, status: c.hidden ? "visible" : "hidden" }, patch({ hidden: !c.hidden })) }] : []),
    ...(c.mine || canModerate ? [{ label: "মুছে ফেলুন", onClick: remove, danger: true }] : []),
  ];

  const like = () => {
    if (!signedIn) { window.location.href = `/login?next=${encodeURIComponent(pathname + "#comments")}`; return; }
    void post({ action: "like", commentId: c.id, on: !c.liked }, patch({ liked: !c.liked, likes: Math.max(0, c.likes + (c.liked ? -1 : 1)) }));
  };
  const replyCount = small ? 0 : thread.comments.filter((x) => x.parentId === c.id).length;
  const dot = <span aria-hidden className="text-[#9aa6ae]">·</span>;

  return (
    <>
    <ReportDialog
      open={reporting}
      onClose={() => setReporting(false)}
      title="মন্তব্য রিপোর্ট করুন"
      subtitle={`${c.author.name}: ${c.body.slice(0, 60)}`}
      reasons={COMMENT_REASONS}
      onSubmit={async (reason, details) => {
        const label = COMMENT_REASONS.find((r) => r.value === reason)?.label ?? reason;
        const res = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "report", commentId: c.id, reason: `${label}${details ? ": " + details : ""}`.slice(0, 300) }) }).catch(() => null);
        if (res?.ok) return null;
        return ((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? "পাঠানো যায়নি, আবার চেষ্টা করুন।";
      }}
    />
    <article id={`comment-${c.id}`} className={cn("flex scroll-mt-28 gap-3 rounded-lg transition-shadow duration-700", c.hidden && "opacity-60", focused && "ring-2 ring-accent ring-offset-4 ring-offset-card")}>
      <PersonAvatar name={c.author.name} url={c.author.avatar} size={small ? 32 : 40} />
      <div className="min-w-0 flex-1">
        {editing ? (
          <Composer
            avatar={null}
            autoFocus
            small
            initial={c.body}
            placeholder="মন্তব্য সম্পাদনা করুন"
            onCancel={() => setEditing(false)}
            onSubmit={async (body) => {
              setEditing(false);
              return post({ action: "edit", commentId: c.id, body }, patch({ body: body.trim(), editedAt: new Date().toISOString() }));
            }}
          />
        ) : (
          <>
            <div className="rounded-xl rounded-tl-none bg-[#f2f4f5] px-3.5 pb-2.5 pt-2">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-1.5 text-[14px] font-bold leading-snug text-[#0d3550]">
                    {c.author.name}
                    {c.author.badge && <span className="rounded bg-primary/10 px-1.5 py-px text-[10.5px] font-semibold text-primary">{c.author.badge}</span>}
                    {c.mine && <span className="rounded bg-[#e7ecef] px-1.5 py-px text-[10.5px] font-semibold text-[#5f6b73]">আপনি</span>}
                    {c.hidden && <span className="rounded bg-amber-100 px-1.5 py-px text-[10.5px] font-semibold text-amber-800">লুকানো</span>}
                  </p>
                  {c.author.headline && <p className="truncate text-[12px] leading-snug text-muted-foreground">{c.author.headline}</p>}
                </div>
                <time dateTime={c.createdAt} title={new Date(c.createdAt).toLocaleString("bn-BD")} className="shrink-0 pt-0.5 text-[12px] text-muted-foreground">{timeAgo(c.createdAt)}{c.editedAt && " · সম্পাদিত"}</time>
                <Menu items={menu} />
              </div>
              <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-foreground">
                <RichText text={long ? c.body.slice(0, 380) + "…" : c.body} />
                {long && <button onClick={() => setExpanded(true)} className="ml-1 font-semibold text-muted-foreground hover:underline">…আরও দেখুন</button>}
              </p>
            </div>
            <div className="mt-1 flex items-center gap-1 pl-1 text-[13px] font-semibold text-muted-foreground">
              <button onClick={like} aria-pressed={c.liked} className={cn("rounded px-1.5 py-0.5 hover:bg-muted", c.liked && "text-[#1662d4]")}>লাইক</button>
              {c.likes > 0 && <span className="inline-flex items-center gap-1 font-normal">{dot}<ReactionBadge kind="like" size={16} />{toBnDigits(c.likes)}</span>}
              <span aria-hidden className="mx-1 h-3.5 w-px bg-[#cfd8de]" />
              {signedIn ? <button onClick={onReply} className="rounded px-1.5 py-0.5 hover:bg-muted">উত্তর দিন</button> : <span className="px-1.5">উত্তর</span>}
              {replyCount > 0 && <span className="inline-flex items-center gap-1 font-normal">{dot}{toBnDigits(replyCount)}টি উত্তর</span>}
            </div>
          </>
        )}
      </div>
    </article>
    </>
  );
}

function Menu({ items }: { items: { label: string; onClick: () => void; danger?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!items.length) return null;
  return (
    <div ref={ref} className="relative -mr-1.5 -mt-0.5 shrink-0">
      <button
        type="button"
        aria-label="আরও অপশন"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground aria-expanded:bg-muted"
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl bg-card py-1 shadow-[0_2px_12px_rgba(0,0,0,0.12)] ring-1 ring-border">
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              onClick={() => { setOpen(false); it.onClick(); }}
              className={cn("block w-full px-3 py-2 text-left text-sm hover:bg-muted", it.danger ? "text-rose-600" : "text-foreground")}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
