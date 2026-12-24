/**
 * Islamic inheritance (Hanafi). Fixed shares (fara'id), residuaries ('asaba),
 * proportional reduction ('awl) and return (radd, not to spouses).
 */
export type HeirKey =
  | "husband" | "wife" | "son" | "daughter" | "sonsSon" | "sonsDaughter" | "father" | "mother" | "grandfather" | "grandmotherM" | "grandmotherF"
  | "brother" | "sister" | "halfBrotherF" | "halfSisterF" | "halfSiblingM" | "brothersSon" | "halfBrothersSon" | "uncle" | "halfUncle" | "unclesSon";

export const HEIRS: { key: HeirKey; label: string; max: number; group: string }[] = [
  { key: "husband", label: "স্বামী", max: 1, group: "স্বামী-স্ত্রী" },
  { key: "wife", label: "স্ত্রী", max: 4, group: "স্বামী-স্ত্রী" },
  { key: "son", label: "ছেলে", max: 20, group: "সন্তান" },
  { key: "daughter", label: "মেয়ে", max: 20, group: "সন্তান" },
  { key: "sonsSon", label: "ছেলের ছেলে (পোতা)", max: 20, group: "সন্তান" },
  { key: "sonsDaughter", label: "ছেলের মেয়ে (পুতনী)", max: 20, group: "সন্তান" },
  { key: "father", label: "বাবা", max: 1, group: "পিতা-মাতা" },
  { key: "mother", label: "মা", max: 1, group: "পিতা-মাতা" },
  { key: "grandfather", label: "দাদা", max: 1, group: "দাদা-দাদি" },
  { key: "grandmotherF", label: "দাদি (বাবার মা)", max: 1, group: "দাদা-দাদি" },
  { key: "grandmotherM", label: "নানি (মায়ের মা)", max: 1, group: "দাদা-দাদি" },
  { key: "brother", label: "আপন ভাই", max: 20, group: "ভাই-বোন" },
  { key: "sister", label: "আপন বোন", max: 20, group: "ভাই-বোন" },
  { key: "halfBrotherF", label: "বৈমাত্রেয় ভাই (একই বাবা)", max: 20, group: "ভাই-বোন" },
  { key: "halfSisterF", label: "বৈমাত্রেয় বোন (একই বাবা)", max: 20, group: "ভাই-বোন" },
  { key: "halfSiblingM", label: "বৈপিত্রেয় ভাই/বোন (একই মা)", max: 20, group: "ভাই-বোন" },
  { key: "brothersSon", label: "আপন ভাইয়ের ছেলে", max: 20, group: "অন্যান্য" },
  { key: "halfBrothersSon", label: "বৈমাত্রেয় ভাইয়ের ছেলে", max: 20, group: "অন্যান্য" },
  { key: "uncle", label: "আপন চাচা", max: 20, group: "অন্যান্য" },
  { key: "halfUncle", label: "বৈমাত্রেয় চাচা", max: 20, group: "অন্যান্য" },
  { key: "unclesSon", label: "আপন চাচার ছেলে", max: 20, group: "অন্যান্য" },
];

// Exact fractions.
type F = [number, number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const fr = (n: number, d: number): F => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
const add = (a: F, b: F) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub = (a: F, b: F) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const mul = (a: F, b: F) => fr(a[0] * b[0], a[1] * b[1]);
const div = (a: F, b: F) => fr(a[0] * b[1], a[1] * b[0]);
const val = (a: F) => a[0] / a[1];
const ZERO: F = [0, 1];

export interface HeirShare { key: HeirKey; label: string; count: number; share: F; basis: string; excludedBy?: string }
export interface MirathResult { shares: HeirShare[]; excluded: HeirShare[]; notes: string[]; leftover: F }

export function calculate(c: Partial<Record<HeirKey, number>>): MirathResult {
  const n = (k: HeirKey) => Math.max(0, Math.floor(c[k] ?? 0));
  const has = (k: HeirKey) => n(k) > 0;
  const label = (k: HeirKey) => HEIRS.find((h) => h.key === k)!.label;
  const notes: string[] = [];
  const excluded: HeirShare[] = [];
  const fixed = new Map<HeirKey, { share: F; basis: string }>();
  const exclude = (k: HeirKey, by: string) => has(k) && excluded.push({ key: k, label: label(k), count: n(k), share: ZERO, basis: "", excludedBy: by });

  const sons = has("son"), sonsSons = !sons && has("sonsSon");
  const maleDesc = sons || sonsSons;
  const anyDesc = sons || has("daughter") || has("sonsSon") || has("sonsDaughter");
  const father = has("father"), grandfather = !father && has("grandfather");
  if (has("grandfather") && father) exclude("grandfather", "বাবা");
  const siblingsCount = n("brother") + n("sister") + n("halfBrotherF") + n("halfSisterF") + n("halfSiblingM");

  // Spouses
  if (has("husband")) fixed.set("husband", anyDesc ? { share: fr(1, 4), basis: "সন্তান থাকায় ১/৪" } : { share: fr(1, 2), basis: "সন্তান না থাকায় ১/২" });
  if (has("wife")) fixed.set("wife", anyDesc ? { share: fr(1, 8), basis: "সন্তান থাকায় ১/৮ (সব স্ত্রী মিলে)" } : { share: fr(1, 4), basis: "সন্তান না থাকায় ১/৪ (সব স্ত্রী মিলে)" });

  // Daughters
  if (has("daughter") && !sons) fixed.set("daughter", n("daughter") === 1 ? { share: fr(1, 2), basis: "একমাত্র মেয়ে ১/২" } : { share: fr(2, 3), basis: "একাধিক মেয়ে মিলে ২/৩" });
  // Son's daughters
  if (has("sonsDaughter")) {
    if (sons) exclude("sonsDaughter", "ছেলে");
    else if (!has("sonsSon")) {
      if (!has("daughter")) fixed.set("sonsDaughter", n("sonsDaughter") === 1 ? { share: fr(1, 2), basis: "১/২" } : { share: fr(2, 3), basis: "মিলে ২/৩" });
      else if (n("daughter") === 1) fixed.set("sonsDaughter", { share: fr(1, 6), basis: "এক মেয়ের সাথে ২/৩ পূরণে ১/৬" });
      else exclude("sonsDaughter", "দুই বা ততোধিক মেয়ে");
    }
  }
  if (has("sonsSon") && sons) exclude("sonsSon", "ছেলে");

  // Father / grandfather fixed part
  const ascendant: HeirKey | null = father ? "father" : grandfather ? "grandfather" : null;
  if (ascendant && anyDesc) fixed.set(ascendant, { share: fr(1, 6), basis: maleDesc ? "পুত্রসন্তান থাকায় ১/৬" : "১/৬, এবং অবশিষ্ট থাকলে তা-ও পাবেন" });

  // Mother
  const umariyya = has("mother") && father && !anyDesc && siblingsCount < 2 && (has("husband") || has("wife"));
  if (has("mother") && !umariyya) fixed.set("mother", anyDesc || siblingsCount >= 2 ? { share: fr(1, 6), basis: anyDesc ? "সন্তান থাকায় ১/৬" : "একাধিক ভাই-বোন থাকায় ১/৬" } : { share: fr(1, 3), basis: "১/৩" });
  // Grandmothers
  if (has("mother")) { exclude("grandmotherF", "মা"); exclude("grandmotherM", "মা"); }
  else {
    const gms: HeirKey[] = [];
    if (has("grandmotherM")) gms.push("grandmotherM");
    if (has("grandmotherF")) { if (father) exclude("grandmotherF", "বাবা"); else gms.push("grandmotherF"); }
    gms.forEach((k) => fixed.set(k, { share: fr(1, 6 * gms.length), basis: gms.length > 1 ? "দাদি-নানি মিলে ১/৬, সমান ভাগে" : "১/৬" }));
  }

  // Maternal half-siblings
  if (has("halfSiblingM")) {
    if (anyDesc) exclude("halfSiblingM", "সন্তান");
    else if (ascendant) exclude("halfSiblingM", ascendant === "father" ? "বাবা" : "দাদা");
    else fixed.set("halfSiblingM", n("halfSiblingM") === 1 ? { share: fr(1, 6), basis: "১/৬" } : { share: fr(1, 3), basis: "মিলে ১/৩, নারী-পুরুষ সমান" });
  }

  // Full and paternal half sisters as fixed sharers
  const blockSiblings = maleDesc ? "পুত্রসন্তান" : ascendant ? (ascendant === "father" ? "বাবা" : "দাদা") : null;
  const femaleDesc = has("daughter") || has("sonsDaughter");
  let sisterWithDaughters = false;
  if (blockSiblings) for (const k of ["brother", "sister", "halfBrotherF", "halfSisterF", "brothersSon", "halfBrothersSon", "uncle", "halfUncle", "unclesSon"] as HeirKey[]) exclude(k, blockSiblings);
  else {
    if (has("sister") && !has("brother")) {
      if (femaleDesc) sisterWithDaughters = true;
      else fixed.set("sister", n("sister") === 1 ? { share: fr(1, 2), basis: "১/২" } : { share: fr(2, 3), basis: "মিলে ২/৩" });
    }
    if (has("halfSisterF") && !has("halfBrotherF")) {
      if (has("brother")) exclude("halfSisterF", "আপন ভাই");
      else if (sisterWithDaughters) exclude("halfSisterF", "মেয়ের সাথে আপন বোন (আসাবা)");
      else if (has("sister")) {
        if (n("sister") === 1 && !femaleDesc) fixed.set("halfSisterF", { share: fr(1, 6), basis: "এক আপন বোনের সাথে ২/৩ পূরণে ১/৬" });
        else exclude("halfSisterF", n("sister") >= 2 ? "দুই বা ততোধিক আপন বোন" : "আপন বোন");
      } else if (femaleDesc) { /* residuary with daughters, handled below */ }
      else fixed.set("halfSisterF", n("halfSisterF") === 1 ? { share: fr(1, 2), basis: "১/২" } : { share: fr(2, 3), basis: "মিলে ২/৩" });
    }
  }

  // Residuaries in order
  type Res = { keys: { k: HeirKey; w: number }[]; basis: string };
  let residuary: Res | null = null;
  if (sons) residuary = { keys: [{ k: "son", w: 2 }, ...(has("daughter") ? [{ k: "daughter" as HeirKey, w: 1 }] : [])], basis: "আসাবা: ছেলে মেয়ের দ্বিগুণ" };
  else if (has("sonsSon")) residuary = { keys: [{ k: "sonsSon", w: 2 }, ...(has("sonsDaughter") ? [{ k: "sonsDaughter" as HeirKey, w: 1 }] : [])], basis: "আসাবা: পুরুষ নারীর দ্বিগুণ" };
  else if (ascendant) residuary = { keys: [{ k: ascendant, w: 1 }], basis: "আসাবা হিসেবে অবশিষ্ট" };
  else if (!blockSiblings) {
    if (has("brother")) residuary = { keys: [{ k: "brother", w: 2 }, ...(has("sister") ? [{ k: "sister" as HeirKey, w: 1 }] : [])], basis: "আসাবা: ভাই বোনের দ্বিগুণ" };
    else if (sisterWithDaughters) residuary = { keys: [{ k: "sister", w: 1 }], basis: "মেয়ের সাথে আপন বোন আসাবা" };
    else if (has("halfBrotherF")) residuary = { keys: [{ k: "halfBrotherF", w: 2 }, ...(has("halfSisterF") ? [{ k: "halfSisterF" as HeirKey, w: 1 }] : [])], basis: "আসাবা: ভাই বোনের দ্বিগুণ" };
    else if (has("halfSisterF") && femaleDesc && !has("sister")) residuary = { keys: [{ k: "halfSisterF", w: 1 }], basis: "মেয়ের সাথে বৈমাত্রেয় বোন আসাবা" };
    else {
      const order: HeirKey[] = ["brothersSon", "halfBrothersSon", "uncle", "halfUncle", "unclesSon"];
      const first = order.find(has);
      if (first) { residuary = { keys: [{ k: first, w: 1 }], basis: "নিকটতম আসাবা" }; order.slice(order.indexOf(first) + 1).forEach((k) => exclude(k, label(first))); }
    }
    if (residuary && residuary.keys[0]!.k !== "brother" && has("brother") === false) { /* nothing */ }
    if (has("brother")) ["halfBrotherF", "brothersSon", "halfBrothersSon", "uncle", "halfUncle", "unclesSon"].forEach((k) => exclude(k as HeirKey, "আপন ভাই"));
    else if (sisterWithDaughters) ["halfBrotherF", "brothersSon", "halfBrothersSon", "uncle", "halfUncle", "unclesSon"].forEach((k) => exclude(k as HeirKey, "মেয়ের সাথে আপন বোন"));
    else if (has("halfBrotherF")) ["brothersSon", "halfBrothersSon", "uncle", "halfUncle", "unclesSon"].forEach((k) => exclude(k as HeirKey, "বৈমাত্রেয় ভাই"));
  }

  // 'Umariyyatain: mother gets a third of what remains after the spouse.
  if (umariyya) {
    const spouse = fixed.get(has("husband") ? "husband" : "wife")!.share;
    fixed.set("mother", { share: mul(sub([1, 1], spouse), fr(1, 3)), basis: "উমারিয়্যাতাইন: স্বামী/স্ত্রীর অংশের পর বাকির ১/৩" });
  }

  let total = [...fixed.values()].reduce((s, x) => add(s, x.share), ZERO);
  const shares = new Map<HeirKey, { share: F; basis: string }>();
  if (val(total) > 1) {
    notes.push(`নির্ধারিত অংশের যোগফল ${total[0]}/${total[1]}, যা পুরো সম্পদের বেশি; তাই 'আউল' করে সবার অংশ আনুপাতিক হারে কমানো হয়েছে।`);
    for (const [k, x] of fixed) shares.set(k, { share: div(x.share, total), basis: `${x.basis} (আউল-সহ)` });
    total = [1, 1];
  } else for (const [k, x] of fixed) shares.set(k, { ...x });

  let rest = sub([1, 1], total);
  if (residuary && val(rest) > 0) {
    const weight = residuary.keys.reduce((s, x) => s + x.w * n(x.k), 0);
    for (const x of residuary.keys) {
      const part = mul(rest, fr(x.w * n(x.k), weight));
      const prev = shares.get(x.k);
      shares.set(x.k, { share: prev ? add(prev.share, part) : part, basis: prev ? `${prev.basis}; সাথে অবশিষ্ট` : residuary.basis });
    }
    rest = ZERO;
  } else if (residuary && val(rest) <= 0) {
    for (const x of residuary.keys) if (!shares.has(x.k)) excluded.push({ key: x.k, label: label(x.k), count: n(x.k), share: ZERO, basis: "", excludedBy: "অবশিষ্ট কিছু নেই" });
  }

  // Radd: give the remainder back to sharers other than spouses.
  if (val(rest) > 0) {
    const raddKeys = [...shares.keys()].filter((k) => k !== "husband" && k !== "wife");
    if (raddKeys.length) {
      const base = raddKeys.reduce((s, k) => add(s, shares.get(k)!.share), ZERO);
      for (const k of raddKeys) { const x = shares.get(k)!; shares.set(k, { share: add(x.share, mul(rest, div(x.share, base))), basis: `${x.basis} (রদ-সহ)` }); }
      notes.push("অবশিষ্ট অংশ স্বামী/স্ত্রী ছাড়া অন্য অংশীদারদের মধ্যে তাদের অংশের অনুপাতে ফেরত (রদ) দেওয়া হয়েছে।");
      rest = ZERO;
    } else if (shares.size) {
      notes.push("স্বামী/স্ত্রী ছাড়া কোনো ওয়ারিস নেই। অবশিষ্ট অংশ যাবিল আরহাম (যেমন মেয়ের সন্তান, বোনের সন্তান, মামা, খালা) পাবেন; তারাও না থাকলে পরবর্তী আলেমগণের মতে স্বামী/স্ত্রীকেই ফেরত দেওয়া হয়। স্থানীয় মুফতির পরামর্শ নিন।");
    }
  }

  const out: HeirShare[] = HEIRS.filter((h) => shares.has(h.key)).map((h) => ({ key: h.key, label: h.label, count: n(h.key), share: shares.get(h.key)!.share, basis: shares.get(h.key)!.basis }));
  return { shares: out, excluded, notes, leftover: rest };
}

export const fracText = (f: F) => `${f[0]}/${f[1]}`;
export const fracValue = val;
