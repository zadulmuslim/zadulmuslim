"use client";
import { useDialog } from "@/components/ui/dialogs";
import { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { calculate, fracText, fracValue, HEIRS, type HeirKey } from "@/lib/mirath";
import { cn, toBnDigits } from "@/lib/utils";

const money = (n: number) => toBnDigits(Math.round(n).toLocaleString("en-IN"));
const num = (s: string) => Number(s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "")) || 0;

/** Hanafi inheritance calculator: estate after debts, funeral and bequest, then each heir's share. */
export function MirathCalculator() {
  const dialog = useDialog();
  const [gender, setGender] = useState<"male" | "female">("male");
  const [counts, setCounts] = useState<Partial<Record<HeirKey, number>>>({});
  const [estate, setEstate] = useState(""), [debt, setDebt] = useState(""), [funeral, setFuneral] = useState(""), [will, setWill] = useState("");

  const visible = HEIRS.filter((h) => !(gender === "male" && h.key === "husband") && !(gender === "female" && h.key === "wife"));
  const groups = [...new Set(visible.map((h) => h.group))];
  const set = (k: HeirKey, v: number) => setCounts((c) => ({ ...c, [k]: Math.max(0, Math.min(HEIRS.find((h) => h.key === k)!.max, v)) }));

  const net = useMemo(() => {
    const afterDebt = Math.max(0, num(estate) - num(funeral) - num(debt));
    const bequest = Math.min(num(will), afterDebt / 3);
    return { afterDebt, bequest, net: afterDebt - bequest, capped: num(will) > afterDebt / 3 };
  }, [estate, debt, funeral, will]);
  const clean = useMemo(() => { const c = { ...counts }; if (gender === "male") delete c.husband; else delete c.wife; return c; }, [counts, gender]);
  const result = useMemo(() => calculate(clean), [clean]);
  const any = Object.values(clean).some((v) => (v ?? 0) > 0);

  const field = (label: string, v: string, on: (s: string) => void, hint?: string) => (
    <label className="block">
      <span className="text-sm font-semibold text-[#0d3550]">{label}</span>
      <input inputMode="decimal" value={v} onChange={(e) => on(e.target.value)} placeholder="০" className="mt-1 h-11 w-full rounded-xl border bg-white px-3 text-[15px] outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-4">
        <section className="surface p-4 sm:p-5">
          <h2 className="text-lg font-bold text-[#0d3550]">১. মৃত ব্যক্তি</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {([["male", "পুরুষ"], ["female", "নারী"]] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setGender(v)} aria-pressed={gender === v} className={cn("h-11 rounded-xl border text-[15px] font-semibold", gender === v ? "border-primary bg-primary text-white" : "bg-white hover:border-primary")}>{l}</button>
            ))}
          </div>
        </section>

        <section className="surface p-4 sm:p-5">
          <h2 className="text-lg font-bold text-[#0d3550]">২. সম্পদ (টাকায়)</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {field("মোট সম্পদ", estate, setEstate, "জমি, বাড়ি, নগদ, সোনা ইত্যাদির বর্তমান মূল্য")}
            {field("দাফন-কাফনের খরচ", funeral, setFuneral)}
            {field("ঋণ ও দেনমোহর বকেয়া", debt, setDebt)}
            {field("ওসিয়ত", will, setWill, "সর্বোচ্চ এক-তৃতীয়াংশ, ওয়ারিসের জন্য নয়")}
          </div>
        </section>

        <section className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0d3550]">৩. জীবিত ওয়ারিস</h2>
            <button type="button" onClick={async () => { if (await dialog.confirm({ title: "সব মুছে ফেলবেন?", message: "বাছাই করা সব ওয়ারিশ মুছে যাবে।", tone: "danger", confirmText: "মুছে ফেলুন", cancelText: "না" })) setCounts({}); }} className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><RotateCcw className="size-4" />মুছুন</button>
          </div>
          {groups.map((g) => (
            <div key={g} className="mt-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">{g}</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {visible.filter((h) => h.group === g).map((h) => {
                  const v = counts[h.key] ?? 0;
                  return (
                    <li key={h.key} className={cn("flex items-center justify-between gap-2 rounded-xl border px-3 py-2", v ? "border-primary/40 bg-[#f1f8fc]" : "bg-white")}>
                      <span className="text-[15px]">{h.label}</span>
                      <span className="flex items-center gap-1.5">
                        <button type="button" onClick={() => set(h.key, v - 1)} disabled={!v} aria-label={`${h.label} কমান`} className="grid size-8 place-items-center rounded-lg border bg-white disabled:opacity-40"><Minus className="size-4" /></button>
                        <span className="w-6 text-center font-bold tabular-nums">{toBnDigits(v)}</span>
                        <button type="button" onClick={() => set(h.key, v + 1)} disabled={v >= h.max} aria-label={`${h.label} বাড়ান`} className="grid size-8 place-items-center rounded-lg border bg-white disabled:opacity-40"><Plus className="size-4" /></button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      </div>

      <aside className="lg:sticky lg:top-[calc(var(--nav-h)+16px)] lg:self-start">
        <section className="surface overflow-hidden">
          <div className="cover-band px-5 py-4 text-white">
            <p className="text-sm text-white/80">বণ্টনযোগ্য সম্পদ</p>
            <p className="text-2xl font-bold">৳ {money(net.net)}</p>
            {net.bequest > 0 && <p className="text-xs text-white/75">ওসিয়ত বাদে (ওসিয়ত ৳ {money(net.bequest)}{net.capped ? ", এক-তৃতীয়াংশে সীমিত" : ""})</p>}
          </div>
          {!any ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">বাঁ পাশ থেকে জীবিত ওয়ারিসদের সংখ্যা দিন।</p>
          ) : (
            <div className="px-4 py-4 sm:px-5">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-semibold">ওয়ারিস</th><th className="pb-2 font-semibold">অংশ</th><th className="pb-2 text-right font-semibold">টাকা</th></tr></thead>
                <tbody>
                  {result.shares.map((s) => {
                    const amount = net.net * fracValue(s.share);
                    return (
                      <tr key={s.key} className="border-t align-top">
                        <td className="py-2.5 pr-2"><span className="font-semibold">{s.label}</span>{s.count > 1 && <span className="text-muted-foreground"> × {toBnDigits(s.count)}</span>}<span className="block text-xs text-muted-foreground">{s.basis}</span></td>
                        <td className="py-2.5 pr-2 font-semibold text-primary">{toBnDigits(fracText(s.share))}<span className="block text-xs font-normal text-muted-foreground">{toBnDigits((fracValue(s.share) * 100).toFixed(2))}%</span></td>
                        <td className="py-2.5 text-right font-semibold">৳ {money(amount)}{s.count > 1 && <span className="block text-xs font-normal text-muted-foreground">জনপ্রতি ৳ {money(amount / s.count)}</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {result.excluded.length > 0 && (
                <div className="mt-3 rounded-xl bg-[#f6f8fa] p-3 text-sm">
                  <p className="font-semibold">যারা পাবেন না</p>
                  <ul className="mt-1 space-y-0.5 text-muted-foreground">{result.excluded.map((e) => <li key={e.key}>{e.label}: {e.excludedBy} থাকায়</li>)}</ul>
                </div>
              )}
              {result.notes.map((n, i) => <p key={i} className="mt-3 rounded-xl bg-[#fbf3e2] p-3 text-sm text-[#7a520f]">{n}</p>)}
            </div>
          )}
          <p className="border-t bg-[#f7f9fb] px-5 py-3 text-xs leading-relaxed text-muted-foreground">হানাফি মাযহাব অনুযায়ী হিসাব। জটিল ক্ষেত্রে (গর্ভস্থ সন্তান, নিখোঁজ ব্যক্তি, যাবিল আরহাম) অভিজ্ঞ মুফতির পরামর্শ নিন।</p>
        </section>
      </aside>
    </div>
  );
}
