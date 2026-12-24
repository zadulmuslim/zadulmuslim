"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

/** Sadaqatul fitr per person (Hanafi): half a sa' of wheat, one sa' of the others, as used by the Islamic Foundation Bangladesh. */
const ITEMS = [
  { id: "wheat", label: "গম বা আটা", kg: 1.65, note: "১ কেজি ৬৫০ গ্রাম" },
  { id: "barley", label: "যব", kg: 3.3, note: "৩ কেজি ৩০০ গ্রাম" },
  { id: "dates", label: "খেজুর", kg: 3.3, note: "৩ কেজি ৩০০ গ্রাম" },
  { id: "raisins", label: "কিশমিশ", kg: 3.3, note: "৩ কেজি ৩০০ গ্রাম" },
  { id: "cheese", label: "পনির", kg: 3.3, note: "৩ কেজি ৩০০ গ্রাম" },
] as const;

const num = (s: string) => {
  const n = Number(s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const taka = (n: number) => `৳ ${toBnDigits(Math.round(n).toLocaleString("en-IN"))}`;

export function FitraCalculator() {
  const [people, setPeople] = useState(1);
  const [item, setItem] = useState<(typeof ITEMS)[number]["id"]>("wheat");
  const [price, setPrice] = useState("");
  const it = ITEMS.find((i) => i.id === item)!;
  const per = it.kg * num(price);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="surface space-y-5 p-5">
        <div>
          <p className="text-[15px] font-semibold text-[#0d3550]">কতজনের ফিতরা?</p>
          <p className="text-[13px] text-muted-foreground">নিজের এবং নাবালক সন্তানদের ফিতরা দেওয়া পরিবারের কর্তার ওপর ওয়াজিব।</p>
          <div className="mt-2 flex items-center gap-3">
            <button type="button" onClick={() => setPeople((p) => Math.max(1, p - 1))} aria-label="কমান" className="grid size-11 place-items-center rounded-xl border bg-white hover:border-primary"><Minus className="size-4" /></button>
            <span className="min-w-12 text-center text-[24px] font-bold tabular-nums text-[#0d3550]">{toBnDigits(people)}</span>
            <button type="button" onClick={() => setPeople((p) => Math.min(50, p + 1))} aria-label="বাড়ান" className="grid size-11 place-items-center rounded-xl border bg-white hover:border-primary"><Plus className="size-4" /></button>
            <span className="text-[15px] text-muted-foreground">জন</span>
          </div>
        </div>
        <div>
          <p className="text-[15px] font-semibold text-[#0d3550]">কোন পণ্যের হিসাবে দেবেন?</p>
          <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ITEMS.map((i) => (
              <button key={i.id} type="button" role="radio" aria-checked={item === i.id} onClick={() => setItem(i.id)} className={cn("rounded-xl border px-3 py-2.5 text-left", item === i.id ? "border-primary bg-[#e7f3fa]" : "bg-white hover:border-primary/50")}>
                <span className="block font-semibold text-[#0d3550]">{i.label}</span>
                <span className="block text-[12.5px] text-muted-foreground">জনপ্রতি {i.note}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="text-[15px] font-semibold text-[#0d3550]">এক কেজি {it.label}-এর বাজারদর</span>
          <span className="mt-1 flex items-center rounded-xl border bg-white focus-within:ring-2 focus-within:ring-ring">
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="০" className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base tabular-nums focus:outline-none" />
            <span className="pr-3 text-sm text-muted-foreground">টাকা</span>
          </span>
          <span className="mt-1 block text-[12.5px] text-muted-foreground">ইসলামিক ফাউন্ডেশন প্রতি বছর রমযানে ফিতরার হার ঘোষণা করে; স্থানীয় বাজারদর অনুযায়ী লিখুন।</span>
        </label>
      </div>
      <aside className="h-fit overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0d3550] to-[#0b5f8a] p-5 text-white">
        <p className="text-[14px] text-white/75">জনপ্রতি ফিতরা</p>
        <p className="text-[30px] font-bold">{per ? taka(per) : "–"}</p>
        <p className="mt-4 text-[14px] text-white/75">মোট ({toBnDigits(people)} জন)</p>
        <p className="text-[36px] font-bold text-[#f3cf8c]">{per ? taka(per * people) : "–"}</p>
        <p className="mt-4 text-[13px] leading-relaxed text-white/75">ঈদুল ফিতরের নামাজের আগেই আদায় করা উত্তম; চাইলে রমযানের মধ্যেও আগে দেওয়া যায়। যাকাতের হকদার গরিব-মিসকিনকে দিতে হয়।</p>
      </aside>
    </div>
  );
}
