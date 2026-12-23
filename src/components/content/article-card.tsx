import Link from "next/link";
import { Newspaper } from "lucide-react";
import { formatBnDate } from "@/lib/format";
import { toBnDigits } from "@/lib/utils";

export interface ArticleCardData {
  slug: string;
  title: string;
  excerpt: string | null;
  author_name: string | null;
  reading_minutes: number | null;
  published_at: string | null;
  article_categories?: { name_bn: string; slug: string } | null;
  media?: { public_url: string | null; alt_text: string | null } | null;
}

export function ArticleCard({ a }: { a: ArticleCardData }) {
  return (
    <Link href={`/articles/${a.slug}`} className="surface group flex flex-col overflow-hidden transition-colors hover:border-primary/40">
      {a.media?.public_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.media.public_url} alt={a.media.alt_text ?? ""} loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div className="flex items-center gap-2 border-b bg-secondary/60 px-5 py-3 text-primary">
          <Newspaper className="size-5" aria-hidden />
          <span className="text-xs font-semibold">{a.article_categories?.name_bn ?? "প্রবন্ধ"}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        {a.media?.public_url && a.article_categories && <span className="text-xs font-semibold text-muted-foreground">{a.article_categories.name_bn}</span>}
        <h3 className="mt-1 text-[17px] font-semibold leading-snug text-foreground group-hover:text-primary group-hover:underline">{a.title}</h3>
        {a.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">{a.excerpt}</p>}
        <p className="mt-3 border-t border-dashed pt-2 text-xs text-muted-foreground">
          {a.author_name ? `${a.author_name} · ` : ""}পড়তে {toBnDigits(a.reading_minutes ?? 1)} মিনিট · {formatBnDate(a.published_at)}
        </p>
      </div>
    </Link>
  );
}
