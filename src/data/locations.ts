import { DISTRICTS } from "@/data/districts";
import type { MethodKey } from "@/lib/prayer";

/** A place prayer times can be calculated for. */
export interface Place {
  /** Stable id: "<country>/<slug>", or "gps" for the device location. */
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
  method: MethodKey;
}

export interface Country {
  code: string;
  name: string;
  tz: string;
  method: MethodKey;
  cities: { slug: string; name: string; lat: number; lng: number; tz?: string }[];
}

const BD: Country = {
  code: "bd",
  name: "বাংলাদেশ",
  tz: "Asia/Dhaka",
  method: "karachi",
  cities: [...DISTRICTS].sort((a, b) => a.bn.localeCompare(b.bn, "bn")).map((d) => ({ slug: d.slug, name: d.bn, lat: d.lat, lng: d.lng })),
};

/** Countries with large Bangladeshi communities first, then others. */
export const COUNTRIES: Country[] = [
  BD,
  { code: "sa", name: "সৌদি আরব", tz: "Asia/Riyadh", method: "ummalqura", cities: [
    { slug: "makkah", name: "মক্কা", lat: 21.4225, lng: 39.8262 }, { slug: "madinah", name: "মদিনা", lat: 24.4686, lng: 39.6142 },
    { slug: "riyadh", name: "রিয়াদ", lat: 24.7136, lng: 46.6753 }, { slug: "jeddah", name: "জেদ্দা", lat: 21.4858, lng: 39.1925 },
    { slug: "dammam", name: "দাম্মাম", lat: 26.4207, lng: 50.0888 }, { slug: "taif", name: "তায়েফ", lat: 21.2854, lng: 40.4152 },
    { slug: "abha", name: "আবহা", lat: 18.2465, lng: 42.5117 }, { slug: "tabuk", name: "তাবুক", lat: 28.3835, lng: 36.5662 } ] },
  { code: "ae", name: "সংযুক্ত আরব আমিরাত", tz: "Asia/Dubai", method: "dubai", cities: [
    { slug: "dubai", name: "দুবাই", lat: 25.2048, lng: 55.2708 }, { slug: "abu-dhabi", name: "আবুধাবি", lat: 24.4539, lng: 54.3773 },
    { slug: "sharjah", name: "শারজাহ", lat: 25.3463, lng: 55.4209 }, { slug: "ajman", name: "আজমান", lat: 25.4052, lng: 55.5136 },
    { slug: "al-ain", name: "আল আইন", lat: 24.2075, lng: 55.7447 }, { slug: "ras-al-khaimah", name: "রাস আল খাইমা", lat: 25.8007, lng: 55.9762 } ] },
  { code: "qa", name: "কাতার", tz: "Asia/Qatar", method: "qatar", cities: [
    { slug: "doha", name: "দোহা", lat: 25.2854, lng: 51.531 }, { slug: "al-wakrah", name: "আল ওয়াকরাহ", lat: 25.1715, lng: 51.6034 } ] },
  { code: "kw", name: "কুয়েত", tz: "Asia/Kuwait", method: "kuwait", cities: [
    { slug: "kuwait-city", name: "কুয়েত সিটি", lat: 29.3759, lng: 47.9774 }, { slug: "jahra", name: "জাহরা", lat: 29.3375, lng: 47.6581 } ] },
  { code: "om", name: "ওমান", tz: "Asia/Muscat", method: "mwl", cities: [
    { slug: "muscat", name: "মাস্কাট", lat: 23.588, lng: 58.3829 }, { slug: "salalah", name: "সালালাহ", lat: 17.0151, lng: 54.0924 },
    { slug: "sohar", name: "সোহার", lat: 24.3461, lng: 56.7075 } ] },
  { code: "bh", name: "বাহরাইন", tz: "Asia/Bahrain", method: "mwl", cities: [ { slug: "manama", name: "মানামা", lat: 26.2285, lng: 50.586 } ] },
  { code: "my", name: "মালয়েশিয়া", tz: "Asia/Kuala_Lumpur", method: "singapore", cities: [
    { slug: "kuala-lumpur", name: "কুয়ালালামপুর", lat: 3.139, lng: 101.6869 }, { slug: "johor-bahru", name: "জোহর বাহরু", lat: 1.4927, lng: 103.7414 },
    { slug: "penang", name: "পেনাং", lat: 5.4141, lng: 100.3288 }, { slug: "kota-kinabalu", name: "কোটা কিনাবালু", lat: 5.9804, lng: 116.0735 } ] },
  { code: "sg", name: "সিঙ্গাপুর", tz: "Asia/Singapore", method: "singapore", cities: [ { slug: "singapore", name: "সিঙ্গাপুর", lat: 1.3521, lng: 103.8198 } ] },
  { code: "in", name: "ভারত", tz: "Asia/Kolkata", method: "karachi", cities: [
    { slug: "kolkata", name: "কলকাতা", lat: 22.5726, lng: 88.3639 }, { slug: "delhi", name: "দিল্লি", lat: 28.6139, lng: 77.209 },
    { slug: "mumbai", name: "মুম্বাই", lat: 19.076, lng: 72.8777 }, { slug: "guwahati", name: "গুয়াহাটি", lat: 26.1445, lng: 91.7362 },
    { slug: "agartala", name: "আগরতলা", lat: 23.8315, lng: 91.2868 }, { slug: "hyderabad", name: "হায়দরাবাদ", lat: 17.385, lng: 78.4867 } ] },
  { code: "pk", name: "পাকিস্তান", tz: "Asia/Karachi", method: "karachi", cities: [
    { slug: "karachi", name: "করাচি", lat: 24.8607, lng: 67.0011 }, { slug: "lahore", name: "লাহোর", lat: 31.5204, lng: 74.3587 },
    { slug: "islamabad", name: "ইসলামাবাদ", lat: 33.6844, lng: 73.0479 } ] },
  { code: "mv", name: "মালদ্বীপ", tz: "Indian/Maldives", method: "karachi", cities: [ { slug: "male", name: "মালে", lat: 4.1755, lng: 73.5093 } ] },
  { code: "np", name: "নেপাল", tz: "Asia/Kathmandu", method: "karachi", cities: [ { slug: "kathmandu", name: "কাঠমান্ডু", lat: 27.7172, lng: 85.324 } ] },
  { code: "gb", name: "যুক্তরাজ্য", tz: "Europe/London", method: "moonsighting", cities: [
    { slug: "london", name: "লন্ডন", lat: 51.5074, lng: -0.1278 }, { slug: "birmingham", name: "বার্মিংহাম", lat: 52.4862, lng: -1.8904 },
    { slug: "manchester", name: "ম্যানচেস্টার", lat: 53.4808, lng: -2.2426 }, { slug: "bradford", name: "ব্র্যাডফোর্ড", lat: 53.796, lng: -1.7594 },
    { slug: "oldham", name: "ওল্ডহাম", lat: 53.5409, lng: -2.1114 }, { slug: "luton", name: "লুটন", lat: 51.8787, lng: -0.42 },
    { slug: "glasgow", name: "গ্লাসগো", lat: 55.8642, lng: -4.2518 }, { slug: "cardiff", name: "কার্ডিফ", lat: 51.4816, lng: -3.1791 } ] },
  { code: "us", name: "যুক্তরাষ্ট্র", tz: "America/New_York", method: "isna", cities: [
    { slug: "new-york", name: "নিউ ইয়র্ক", lat: 40.7128, lng: -74.006 }, { slug: "detroit", name: "ডেট্রয়েট", lat: 42.3314, lng: -83.0458, tz: "America/Detroit" },
    { slug: "chicago", name: "শিকাগো", lat: 41.8781, lng: -87.6298, tz: "America/Chicago" }, { slug: "houston", name: "হিউস্টন", lat: 29.7604, lng: -95.3698, tz: "America/Chicago" },
    { slug: "los-angeles", name: "লস অ্যাঞ্জেলেস", lat: 34.0522, lng: -118.2437, tz: "America/Los_Angeles" },
    { slug: "washington", name: "ওয়াশিংটন ডিসি", lat: 38.9072, lng: -77.0369 }, { slug: "atlanta", name: "আটলান্টা", lat: 33.749, lng: -84.388 } ] },
  { code: "ca", name: "কানাডা", tz: "America/Toronto", method: "isna", cities: [
    { slug: "toronto", name: "টরন্টো", lat: 43.6532, lng: -79.3832 }, { slug: "montreal", name: "মন্ট্রিল", lat: 45.5017, lng: -73.5673 },
    { slug: "vancouver", name: "ভ্যানকুভার", lat: 49.2827, lng: -123.1207, tz: "America/Vancouver" }, { slug: "calgary", name: "ক্যালগারি", lat: 51.0447, lng: -114.0719, tz: "America/Edmonton" } ] },
  { code: "it", name: "ইতালি", tz: "Europe/Rome", method: "mwl", cities: [
    { slug: "rome", name: "রোম", lat: 41.9028, lng: 12.4964 }, { slug: "milan", name: "মিলান", lat: 45.4642, lng: 9.19 },
    { slug: "venice", name: "ভেনিস", lat: 45.4408, lng: 12.3155 }, { slug: "naples", name: "নেপলস", lat: 40.8518, lng: 14.2681 } ] },
  { code: "fr", name: "ফ্রান্স", tz: "Europe/Paris", method: "mwl", cities: [ { slug: "paris", name: "প্যারিস", lat: 48.8566, lng: 2.3522 } ] },
  { code: "de", name: "জার্মানি", tz: "Europe/Berlin", method: "mwl", cities: [ { slug: "berlin", name: "বার্লিন", lat: 52.52, lng: 13.405 }, { slug: "frankfurt", name: "ফ্রাঙ্কফুর্ট", lat: 50.1109, lng: 8.6821 } ] },
  { code: "pt", name: "পর্তুগাল", tz: "Europe/Lisbon", method: "mwl", cities: [ { slug: "lisbon", name: "লিসবন", lat: 38.7223, lng: -9.1393 } ] },
  { code: "es", name: "স্পেন", tz: "Europe/Madrid", method: "mwl", cities: [ { slug: "madrid", name: "মাদ্রিদ", lat: 40.4168, lng: -3.7038 }, { slug: "barcelona", name: "বার্সেলোনা", lat: 41.3874, lng: 2.1686 } ] },
  { code: "tr", name: "তুরস্ক", tz: "Europe/Istanbul", method: "turkey", cities: [ { slug: "istanbul", name: "ইস্তাম্বুল", lat: 41.0082, lng: 28.9784 }, { slug: "ankara", name: "আঙ্কারা", lat: 39.9334, lng: 32.8597 } ] },
  { code: "eg", name: "মিশর", tz: "Africa/Cairo", method: "egypt", cities: [ { slug: "cairo", name: "কায়রো", lat: 30.0444, lng: 31.2357 } ] },
  { code: "jo", name: "জর্ডান", tz: "Asia/Amman", method: "mwl", cities: [ { slug: "amman", name: "আম্মান", lat: 31.9454, lng: 35.9284 } ] },
  { code: "ps", name: "ফিলিস্তিন", tz: "Asia/Hebron", method: "mwl", cities: [ { slug: "al-quds", name: "আল কুদস", lat: 31.7683, lng: 35.2137 }, { slug: "gaza", name: "গাজা", lat: 31.5017, lng: 34.4668, tz: "Asia/Gaza" } ] },
  { code: "jp", name: "জাপান", tz: "Asia/Tokyo", method: "mwl", cities: [ { slug: "tokyo", name: "টোকিও", lat: 35.6762, lng: 139.6503 }, { slug: "osaka", name: "ওসাকা", lat: 34.6937, lng: 135.5023 } ] },
  { code: "kr", name: "দক্ষিণ কোরিয়া", tz: "Asia/Seoul", method: "mwl", cities: [ { slug: "seoul", name: "সিউল", lat: 37.5665, lng: 126.978 } ] },
  { code: "au", name: "অস্ট্রেলিয়া", tz: "Australia/Sydney", method: "mwl", cities: [
    { slug: "sydney", name: "সিডনি", lat: -33.8688, lng: 151.2093 }, { slug: "melbourne", name: "মেলবোর্ন", lat: -37.8136, lng: 144.9631, tz: "Australia/Melbourne" },
    { slug: "perth", name: "পার্থ", lat: -31.9505, lng: 115.8605, tz: "Australia/Perth" } ] },
  { code: "lb", name: "লেবানন", tz: "Asia/Beirut", method: "mwl", cities: [ { slug: "beirut", name: "বৈরুত", lat: 33.8938, lng: 35.5018 } ] },
  { code: "ly", name: "লিবিয়া", tz: "Africa/Tripoli", method: "egypt", cities: [ { slug: "tripoli", name: "ত্রিপোলি", lat: 32.8872, lng: 13.1913 } ] },
  { code: "mu", name: "মরিশাস", tz: "Indian/Mauritius", method: "mwl", cities: [ { slug: "port-louis", name: "পোর্ট লুইস", lat: -20.1609, lng: 57.5012 } ] },
  { code: "za", name: "দক্ষিণ আফ্রিকা", tz: "Africa/Johannesburg", method: "mwl", cities: [ { slug: "johannesburg", name: "জোহানেসবার্গ", lat: -26.2041, lng: 28.0473 } ] },
];

export const METHOD_LABEL: Record<MethodKey, string> = {
  karachi: "ইসলামিক ইউনিভার্সিটি, করাচি (বাংলাদেশে প্রচলিত)",
  mwl: "মুসলিম ওয়ার্ল্ড লীগ",
  ummalqura: "উম্মুল কুরা, মক্কা",
  dubai: "দুবাই",
  qatar: "কাতার",
  kuwait: "কুয়েত",
  isna: "ইসলামিক সোসাইটি অফ নর্থ আমেরিকা",
  singapore: "সিঙ্গাপুর / মালয়েশিয়া",
  turkey: "তুরস্ক (দিয়ানেত)",
  egypt: "মিশরীয় জেনারেল অথরিটি",
  moonsighting: "মুনসাইটিং কমিটি (যুক্তরাজ্য)",
};

export function placeOf(country: Country, citySlug: string): Place | null {
  const c = country.cities.find((x) => x.slug === citySlug);
  return c ? { id: `${country.code}/${c.slug}`, name: c.name, country: country.name, lat: c.lat, lng: c.lng, tz: c.tz ?? country.tz, method: country.method } : null;
}

export const DEFAULT_PLACE: Place = placeOf(BD, "dhaka")!;

/** The nearest listed city to a point, with its distance in km. */
export function nearestPlace(lat: number, lng: number): { place: Place; km: number } {
  let best: { place: Place; km: number } | null = null;
  for (const country of COUNTRIES) for (const c of country.cities) {
    const dLat = ((c.lat - lat) * Math.PI) / 180, dLng = ((c.lng - lng) * Math.PI) / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos((lat * Math.PI) / 180) * Math.cos((c.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(h));
    if (!best || km < best.km) best = { place: placeOf(country, c.slug)!, km };
  }
  return best!;
}

const STORE = "zm-place";
const LEGACY = "zm-district";

export function loadPlace(): Place {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const p = JSON.parse(raw) as Place;
      if (typeof p.lat === "number" && typeof p.lng === "number" && p.tz) return p;
    }
    const legacy = localStorage.getItem(LEGACY);
    if (legacy) return placeOf(BD, legacy) ?? DEFAULT_PLACE;
  } catch {}
  return DEFAULT_PLACE;
}

export function savePlace(p: Place) {
  try {
    localStorage.setItem(STORE, JSON.stringify(p));
    // The prayer-times page still reads the Bangladesh district.
    if (p.id.startsWith("bd/")) localStorage.setItem(LEGACY, p.id.slice(3));
    window.dispatchEvent(new CustomEvent("zm:place", { detail: p }));
  } catch {}
}
