/** Hijri (Umm al-Qura) date with Bengali month names and digits, independent of the browser's locale data. */
export const HIJRI_MONTHS_BN = [
  "মুহাররম", "সফর", "রবিউল আউয়াল", "রবিউস সানি", "জুমাদাল উলা", "জুমাদাল উখরা",
  "রজব", "শাবান", "রমজান", "শাওয়াল", "জিলকদ", "জিলহজ",
] as const;

const BN = "০১২৩৪৫৬৭৮৯";
const bnDigits = (n: number | string) => String(n).replace(/\d/g, (d) => BN[Number(d)]!);

export interface HijriParts { day: number; month: number; year: number; monthName: string }

export function hijriParts(d: Date, timeZone = "Asia/Dhaka", offsetDays = 0): HijriParts {
  const date = new Date(d.getTime() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone, day: "numeric", month: "numeric", year: "numeric" }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const month = get("month");
  return { day: get("day"), month, year: get("year"), monthName: HIJRI_MONTHS_BN[month - 1] ?? "" };
}

/**
 * Bangladesh usually starts each Hijri month a day after Saudi Arabia (local moon sighting),
 * so dates are shown one day behind Umm al-Qura. Change here if the Islamic Foundation's
 * announcement differs for a month.
 */
export const HIJRI_BD_OFFSET_DAYS = -1;

/** "১৪ রজব, ১৪৪৮ হিজরি" */
export function hijriBn(d: Date, timeZone = "Asia/Dhaka", offsetDays = HIJRI_BD_OFFSET_DAYS): string {
  const h = hijriParts(d, timeZone, offsetDays);
  return `${bnDigits(h.day)} ${h.monthName}, ${bnDigits(h.year)} হিজরি`;
}
