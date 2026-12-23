import { hijriParts, HIJRI_BD_OFFSET_DAYS, HIJRI_MONTHS_BN } from "@/lib/hijri";

/** Days of the Islamic year that people plan around, by Hijri month and day. */
const EVENTS = [
  { m: 1, d: 1, name: "হিজরি নববর্ষ" },
  { m: 1, d: 10, name: "আশুরা" },
  { m: 3, d: 12, name: "১২ রবিউল আউয়াল" },
  { m: 7, d: 27, name: "শবে মেরাজ" },
  { m: 8, d: 15, name: "শবে বরাত" },
  { m: 9, d: 1, name: "রমজান শুরু" },
  { m: 9, d: 27, name: "শবে কদর (২৭ রমজান)" },
  { m: 10, d: 1, name: "ঈদুল ফিতর" },
  { m: 12, d: 9, name: "আরাফার দিন" },
  { m: 12, d: 10, name: "ঈদুল আযহা" },
] as const;

export interface UpcomingEvent { name: string; hijri: string; date: string; days: number }

/** The next few events from today, by the Bangladesh moon-sighting calendar (estimates). */
export function upcomingEvents(now = new Date(), count = 4): UpcomingEvent[] {
  const out: UpcomingEvent[] = [];
  const bn = (n: number) => String(n).replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[Number(x)]!);
  for (let i = 0; i < 400 && out.length < count; i++) {
    const day = new Date(now.getTime() + i * 86_400_000);
    const h = hijriParts(day, "Asia/Dhaka", HIJRI_BD_OFFSET_DAYS);
    const e = EVENTS.find((x) => x.m === h.month && x.d === h.day);
    if (e && !out.some((o) => o.name === e.name)) {
      out.push({
        name: e.name,
        hijri: `${bn(h.day)} ${HIJRI_MONTHS_BN[h.month - 1]}`,
        date: new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", weekday: "long" }).format(day),
        days: i,
      });
    }
  }
  return out;
}
