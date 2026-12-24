"use client";
import { useState } from "react";
import { ZakatCalculator } from "@/components/tools/zakat-calculator";
import { FitraCalculator } from "@/components/tools/fitra-calculator";
import { cn } from "@/lib/utils";

export function ZakatTabs({ initial = "zakat" }: { initial?: "zakat" | "fitra" }) {
  const [tab, setTab] = useState(initial);
  return (
    <div>
      <div role="tablist" aria-label="হিসাবের ধরন" className="mb-5 flex w-fit gap-1 rounded-full border bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
        {([["zakat", "যাকাত হিসাব"], ["fitra", "ফিতরা হিসাব"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); history.replaceState(null, "", k === "fitra" ? "?tab=fitra" : location.pathname); }} className={cn("rounded-full px-5 py-2 text-[15px] font-bold", tab === k ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>{l}</button>
        ))}
      </div>
      {tab === "zakat" ? <ZakatCalculator /> : <FitraCalculator />}
    </div>
  );
}
