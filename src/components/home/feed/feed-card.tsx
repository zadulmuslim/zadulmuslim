import Link from "next/link";
import { MessageCircle, MessagesSquare, Newspaper, ThumbsUp, BookOpenCheck } from "lucide-react";
import type { FeedItem } from "@/lib/home-feed";
import { formatBnDate } from "@/lib/format";
import { toBnDigits } from "@/lib/utils";
import { PostShare } from "./post-share";

/** One post in the home feed: source row, title, preview, optional image, counts and actions. */
export function FeedCard({ item }: { item: FeedItem }) {
  const Icon = item.kind === "qa" ? MessagesSquare : Newspaper;
  return (
    <article className="surface overflow-hidden">
      <header className="flex items-start gap-2.5 px-4 pt-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-md ${item.kind === "qa" ? "bg-secondary text-primary" : "bg-[#f6ead2] text-[#7a5413]"}`} aria-hidden>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 text-[13px] leading-snug">
          <p className="font-semibold text-foreground">{item.kind === "qa" ? "প্রশ্নোত্তর" : item.author}</p>
          <p className="text-muted-foreground">
            {item.category ? <Link href={item.category.href} className="hover:text-primary hover:underline">{item.category.name}</Link> : item.kind === "qa" ? "মাসয়ালা" : "প্রবন্ধ"}
          </p>
          <p className="text-muted-foreground">
            {formatBnDate(item.publishedAt)}
            {item.readingMinutes ? <span className="ml-2">{toBnDigits(item.readingMinutes)} মিনিটে পড়া</span> : null}
          </p>
        </div>
      </header>

      <Link href={item.href} className="group block px-4 pb-3 pt-2.5">
        <h2 className="text-[17px] font-semibold leading-snug group-hover:text-primary group-hover:underline">{item.title}</h2>
        {item.excerpt && (
          <p className="mt-1.5 line-clamp-3 text-[15px] leading-relaxed text-foreground/85">
            {item.kind === "qa" && <span className="font-medium text-muted-foreground">প্রশ্ন: </span>}
            {item.excerpt}
          </p>
        )}
        <span className="mt-1 inline-block text-sm font-medium text-muted-foreground group-hover:text-primary">
          {item.kind === "qa" ? "উত্তর পড়ুন" : "পুরো লেখা পড়ুন"}
        </span>
      </Link>

      {item.imageUrl && (
        <Link href={item.href} tabIndex={-1} aria-hidden className="block border-y bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imageUrl} alt="" loading="lazy" className="max-h-[360px] w-full object-cover" />
        </Link>
      )}

      {(item.reactions > 0 || item.comments > 0) && (
        <div className="mx-4 flex items-center justify-between border-b py-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            {item.reactions > 0 && (<><span className="grid size-4 place-items-center rounded-full bg-primary text-white"><ThumbsUp className="size-2.5" aria-hidden /></span>{toBnDigits(item.reactions)}</>)}
          </span>
          {item.comments > 0 && <Link href={`${item.href}#comments`} className="hover:text-primary hover:underline">{toBnDigits(item.comments)}টি মন্তব্য</Link>}
        </div>
      )}

      <footer className="flex px-2 py-1 text-sm font-semibold text-muted-foreground">
        <Link href={item.href} className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-2.5 hover:bg-muted">
          <BookOpenCheck className="size-[18px]" aria-hidden />পড়ুন
        </Link>
        <Link href={`${item.href}#comments`} className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-2.5 hover:bg-muted">
          <MessageCircle className="size-[18px]" aria-hidden />মন্তব্য
        </Link>
        <PostShare title={item.title} href={item.href} />
      </footer>
    </article>
  );
}
