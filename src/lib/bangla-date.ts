/**
 * Bangla (Bangabda) date as used in Bangladesh since the 2019 revision:
 * 1 Boishakh = 14 April; Boishakh to Ashwin have 31 days, the rest 30,
 * except Falgun, which has 29 days (30 when that Gregorian year is a leap year).
 */
export const BANGLA_MONTHS = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"] as const;

const BN = "০১২৩৪৫৬৭৮৯";
const bn = (n: number) => String(n).replace(/\d/g, (d) => BN[Number(d)]!);
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function banglaParts(d: Date, timeZone = "Asia/Dhaka") {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-").map(Number);
  const [y, m, day] = p as [number, number, number];
  const today = Date.UTC(y, m - 1, day);
  const startYear = today >= Date.UTC(y, 3, 14) ? y : y - 1;
  let rest = Math.round((today - Date.UTC(startYear, 3, 14)) / 86_400_000);
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let month = 0;
  while (month < 11 && rest >= lengths[month]!) rest -= lengths[month++]!;
  return { day: rest + 1, month: month + 1, year: startYear - 593, monthName: BANGLA_MONTHS[month]! };
}

/** "৯ পৌষ, ১৪৩৩ বঙ্গাব্দ" */
export function banglaDate(d: Date): string {
  const b = banglaParts(d);
  return `${bn(b.day)} ${b.monthName}, ${bn(b.year)} বঙ্গাব্দ`;
}
