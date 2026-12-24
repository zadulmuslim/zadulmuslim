import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { ArabicActions } from "@/components/reading/arabic-actions";
import { ArabicText } from "@/components/reading/arabic-text";
import { getAyahsByRefs, getSurahs } from "@/lib/quran";
import { resolveRef, type Block, type Ref } from "@/lib/guide";
import { cn, toBnDigits } from "@/lib/utils";

/** Short stable id for a passage (links its buttons to its text). */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** **bold** inside guide text. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => (p.startsWith("**") ? <strong key={i} className="font-semibold text-[#0d3550]">{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))}</>;
}

export function RefLinks({ refs, className }: { refs: Ref[]; className?: string }) {
  return (
    <p className={cn("text-[13px] text-muted-foreground", className)}>
      সূত্র:{" "}
      {refs.map((r, i) => {
        const { label, href } = resolveRef(r);
        return (
          <Fragment key={r}>
            {i > 0 && "; "}
            {href ? <Link href={href} className="font-medium text-primary hover:underline">{label}</Link> : label}
          </Fragment>
        );
      })}
    </p>
  );
}

export function DuaCard({ title, ar, tr, bn, refs, note }: { title?: string; ar: string; tr: string; bn: string; refs?: Ref[]; note?: string }) {
  const pid = `d-${hash(ar)}`;
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <figcaption className="flex items-center gap-2 border-b bg-[#f4f8fa] py-1 pl-4 pr-2">
        <span className="min-w-0 flex-1 text-[15px] font-semibold text-[#0d3550]">{title ?? "দু'আ"}</span>
        <ArabicActions pid={pid} ar={ar} bn={bn} source={title ?? "দু'আ"} text={`${title ? title + "\n\n" : ""}${ar}\n\nউচ্চারণ: ${tr}\nঅর্থ: ${bn}`} title={title} />
      </figcaption>
      <div className="space-y-3 px-4 py-4">
        <ArabicText pid={pid} ar={ar} className="text-[length:calc(24px*var(--ar-k,1))] leading-[2.1] text-[#0d3550]" />
        <p className="zm-pr text-[15px] leading-relaxed"><span className="font-semibold text-[#b07d22]">উচ্চারণ: </span>{tr}</p>
        <p className="zm-tr text-[15px] leading-relaxed text-foreground/85"><span className="font-semibold text-primary">অর্থ: </span>{bn}</p>
        {note && <p className="text-[14px] text-muted-foreground">{note}</p>}
        {refs && refs.length > 0 && <RefLinks refs={refs} />}
      </div>
    </figure>
  );
}

async function QuranBlock({ title, at: ref, tr }: { title?: string; at: [number, number, number?]; tr?: string }) {
  const [[ayahs = []] = [], surahs] = await Promise.all([getAyahsByRefs([ref]), getSurahs()]);
  const s = surahs.find((x) => x.number === ref[0]);
  const range = ref[2] && ref[2] !== ref[1] ? `${toBnDigits(ref[1])}-${toBnDigits(ref[2])}` : toBnDigits(ref[1]);
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b bg-[#f4f8fa] py-1 pl-4 pr-2">
        <span className="text-[15px] font-semibold text-[#0d3550]">{title ?? `সূরা ${s?.name_bn ?? ""}`}</span>
        <span className="flex items-center">
          <Link href={`/quran/${ref[0]}#a-${ref[1]}`} className="text-[13px] font-medium text-primary hover:underline">{s?.name_bn} {toBnDigits(ref[0])}:{range}</Link>
          {ayahs.length > 0 && <ArabicActions pid={`q-${ref[0]}-${ref[1]}`} quran={ref} source={`সূরা ${s?.name_bn ?? ""} ${ref[0]}:${ref[1]}${ref[2] && ref[2] !== ref[1] ? "-" + ref[2] : ""}`} ar={ayahs.map((a) => a.text_ar).join(" ")} bn={ayahs.map((a) => a.text_bn).join(" ")} className="-mr-2 ml-1" title={title} text={`${ayahs.map((a) => a.text_ar).join(" ")}\n\n${ayahs.map((a) => a.text_bn).join(" ")}\n\n– সূরা ${s?.name_bn ?? ""} ${ref[0]}:${ref[1]}${ref[2] && ref[2] !== ref[1] ? "-" + ref[2] : ""}`} />}
        </span>
      </figcaption>
      {ayahs.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted-foreground">আয়াত লোড করা যায়নি। <Link className="text-primary underline" href={`/quran/${ref[0]}`}>কুরআনে পড়ুন</Link></p>
      ) : (
        <div className="space-y-3 px-4 py-4">
          <ArabicText quran pid={`q-${ref[0]}-${ref[1]}`} ar={ayahs.map((a) => `${a.text_ar} ﴿${a.ayah.toLocaleString("ar-EG")}﴾`).join(" ")} className="text-[length:calc(26px*var(--ar-k,1))] leading-[2.2] text-[#0d3550]" />
          {tr && <p className="zm-pr text-[15px] leading-relaxed"><span className="font-semibold text-[#b07d22]">উচ্চারণ: </span>{tr}</p>}
          <p className="zm-tr text-[15px] leading-relaxed text-foreground/85"><span className="font-semibold text-primary">অর্থ: </span>{ayahs.map((a) => a.text_bn).join(" ")}</p>
        </div>
      )}
    </figure>
  );
}

export function GuideBlock({ block }: { block: Block }): ReactNode {
  switch (block.t) {
    case "p":
      return <p className="text-[16px] leading-[1.85]"><Rich text={block.text} /></p>;
    case "list":
      return (
        <ul className="space-y-1.5 pl-1">
          {block.items.map((x) => (
            <li key={x} className="flex gap-2.5 text-[16px] leading-[1.75]"><span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-[#b07d22]" aria-hidden /><span><Rich text={x} /></span></li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="space-y-2.5">
          {block.items.map((x, i) => (
            <li key={x} className="flex gap-3 text-[16px] leading-[1.75]">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white">{toBnDigits(i + 1)}</span>
              <span><Rich text={x} /></span>
            </li>
          ))}
        </ol>
      );
    case "dua":
      return <DuaCard {...block} />;
    case "quran":
      return <QuranBlock {...block} />;
    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[420px] text-left text-[15px]">
            {block.caption && <caption className="px-4 pt-3 text-left text-sm text-muted-foreground">{block.caption}</caption>}
            <thead><tr className="border-b bg-[#f4f8fa] text-[#0d3550]">{block.head.map((h) => <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i} className="border-b last:border-0">{r.map((c, j) => <td key={j} className={cn("px-3 py-2.5 align-top", j === 0 && "font-semibold text-[#0d3550]")}><Rich text={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "items":
      return (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {block.items.map((x) => (
            <li key={x.text} className="flex gap-3 px-4 py-3">
              <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-[#e9f6ef] text-[#1f8a5b]" aria-hidden>
                <svg viewBox="0 0 16 16" className="size-3"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] leading-[1.7]"><Rich text={x.text} /></span>
                {x.refs && x.refs.length > 0 && <RefLinks refs={x.refs} className="mt-0.5" />}
              </span>
            </li>
          ))}
        </ul>
      );
    case "note":
      return (
        <p className={cn("rounded-xl border-l-4 px-4 py-3 text-[15px] leading-relaxed", block.tone === "warn" ? "border-[#c0392b] bg-[#fdf1ef]" : "border-[#e6b740] bg-[#fdf8ec]")}>
          <Rich text={block.text} />
        </p>
      );
  }
}
