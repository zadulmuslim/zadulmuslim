/**
 * Single source of truth for Zadulmuslim branding.
 * Bengali UI text uses `nameBn` (যাদুল মুসলিম); technical identifiers,
 * metadata and English contexts use `name` (Zadulmuslim).
 */
export const siteConfig = {
  name: "Zadulmuslim",
  nameBn: "যাদুল মুসলিম",
  slug: "zadulmuslim",
  tagline: "ইসলামী জ্ঞানের আলোয় জীবনের পাথেয়",
  description:
    "কুরআন, হাদীস, ফিকহ, নামাজের সময়, দু'আ ও মাসায়েল – নির্ভরযোগ্য আলেমদের দিকনির্দেশনায়।",
  descriptionEn:
    "Zadulmuslim – Quran, Hadith, Fiqh, prayer times, du'a and Islamic Q&A in Bengali, guided by trusted scholars.",
  /** Associated platform names kept alongside the main brand. */
  associatedPlatforms: ["ফিকহ লাইট", "হিদায়াহ হাব"] as const,
  footerAbout: "কুরআন ও সুন্নাহর আলোয় বাংলা ভাষাভাষী উম্মাহর সেবায়।",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "production" ? "https://www.zadulmuslim.org" : "http://localhost:3000"),
  locale: "bn_BD",
  contact: {
    location: "ঢাকা, বাংলাদেশ",
    email: "zadulmuslim026@gmail.com",
  },
  copyrightYear: "২০২৬",
} as const;

export type SiteConfig = typeof siteConfig;

export const mainNav = [
  { label: "কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "মাসয়ালা-মাসায়েল", href: "/qa" },
  { label: "সীরাত", href: "/seerah" },
  { label: "জীবনী", href: "/biography" },
  { label: "প্রবন্ধ", href: "/articles" },
  { label: "প্রশ্নোত্তর", href: "/qa" },
  { label: "অডিও-ভিডিও", href: "/lectures" },
  { label: "দু'আ", href: "/dua" },
  { label: "নামাজ শিক্ষা", href: "/salat" },
  { label: "সুন্নাহ", href: "/sunnah" },
  { label: "হজ্জ ও উমরা", href: "/hajj" },
  { label: "যাকাত ক্যালকুলেশন", href: "/zakat" },
  { label: "নামাজের সময়", href: "/prayer-times" },
] as const;

export const quickLinks = [
  { label: "কুরআন", href: "/quran", icon: "📖" },
  { label: "হাদীস", href: "/hadith", icon: "📜" },
  { label: "মাসয়ালা-মাসায়েল", href: "/qa", icon: "⚖️" },
  { label: "সীরাত", href: "/seerah", icon: "🌙" },
  { label: "জীবনী", href: "/biography", icon: "👤" },
  { label: "প্রবন্ধ", href: "/articles", icon: "✍️" },
  { label: "প্রশ্নোত্তর", href: "/qa", icon: "❓" },
  { label: "দু'আ", href: "/dua", icon: "🤲" },
  { label: "লাইব্রেরি", href: "/library", icon: "📚" },
  { label: "নামাজের সময়", href: "/prayer-times", icon: "🕌" },
  // Shown on phones only (fills the 3-column grid to four full rows).
  { label: "যাকাত হিসাব", href: "/zakat", icon: "💰", mobileOnly: true },
  { label: "অডিও-ভিডিও", href: "/lectures", icon: "🎙️", mobileOnly: true },
  { label: "অনুসন্ধান", href: "/search", icon: "🔎", mobileOnly: true },
] as const;

/** Footer link columns. */
export const footerColumns = [
  {
    title: "ইলম",
    links: [
      { label: "কুরআন", href: "/quran" },
      { label: "হাদীস", href: "/hadith" },
      { label: "মাসয়ালা-মাসায়েল", href: "/qa" },
      { label: "সীরাত", href: "/seerah" },
      { label: "জীবনী", href: "/biography" },
      { label: "লাইব্রেরি", href: "/library" },
    ],
  },
  {
    title: "প্রশ্নোত্তর ও প্রবন্ধ",
    links: [
      { label: "সব প্রশ্নোত্তর", href: "/qa" },
      { label: "প্রশ্ন করুন", href: "/ask" },
      { label: "প্রবন্ধ", href: "/articles" },
      { label: "আধুনিক মাসায়েল", href: "/qa?category=modern-masail" },
      { label: "বিবাহ ও পরিবার", href: "/qa?category=nikah-family" },
      { label: "অনুসন্ধান", href: "/search" },
    ],
  },
  {
    title: "আমল ও টুলস",
    links: [
      { label: "নামাজ শিক্ষা", href: "/salat" },
      { label: "সুন্নাহ", href: "/sunnah" },
      { label: "হজ্জ ও উমরা", href: "/hajj" },
      { label: "নামাজের সময়", href: "/prayer-times" },
      { label: "দু'আ", href: "/dua" },
      { label: "যাকাত ক্যালকুলেশন", href: "/zakat" },
      { label: "মিরাছ ক্যালকুলেটর", href: "/mirath" },
      { label: "তাসবীহ", href: "/tasbih" },
      { label: "কিবলা", href: "/qibla" },
      { label: "অডিও-ভিডিও", href: "/lectures" },
      { label: "আমার অ্যাকাউন্ট", href: "/account" },
    ],
  },
] as const;

/** Credit for the team that built the site. */
export const developer = { name: "Nirdeshona Web Development", url: "https://web.nirdeshona.com" } as const;

export const legalLinks = [
  { label: "আমাদের সম্পর্কে", href: "/about" },
  { label: "গোপনীয়তা নীতি", href: "/privacy" },
  { label: "ব্যবহারের শর্তাবলি", href: "/terms" },
  { label: "যোগাযোগ", href: "/contact" },
] as const;

/** Section routes that exist as placeholders until each module is built. */
export const sectionPages: Record<string, string> = {
  app: "অ্যাপ ডাউনলোড",
};

/** Grouped navigation for the desktop mega menu and the mobile drawer. */
export interface NavLink {
  label: string;
  href: string;
  description?: string;
  icon?: string;
}
export interface NavGroup {
  label: string;
  href: string;
  description: string;
  columns: { title: string; links: NavLink[] }[];
  feature?: { title: string; body: string; href: string; cta: string };
}

export const navGroups: NavGroup[] = [
  {
    label: "ইলম",
    href: "/quran",
    description: "কুরআন, হাদীস, সীরাত ও ইসলামী জ্ঞানভান্ডার",
    columns: [
      {
        title: "মূল উৎস",
        links: [
          { label: "কুরআন", href: "/quran", description: "তিলাওয়াত, অনুবাদ ও তাফসীর", icon: "📖" },
          { label: "হাদীস", href: "/hadith", description: "সহীহ হাদীস সংকলন", icon: "📜" },
          { label: "মাসয়ালা-মাসায়েল", href: "/qa", description: "বিষয়ভিত্তিক ফিকহী মাসআলা", icon: "⚖️" },
        ],
      },
      {
        title: "ইতিহাস ও জীবনী",
        links: [
          { label: "সীরাত", href: "/seerah", description: "রাসূলুল্লাহ ﷺ-এর জীবনী", icon: "🌙" },
          { label: "জীবনী", href: "/biography", description: "সাহাবী, তাবেয়ী ও আলেমগণ", icon: "👤" },
          { label: "লাইব্রেরি", href: "/library", description: "বই ও ডাউনলোডযোগ্য রিসোর্স", icon: "📚" },
        ],
      },
    ],
    feature: { title: "অডিও-ভিডিও", body: "নির্ভরযোগ্য আলেমদের বয়ান, দরস ও হামদ-নাত।", href: "/lectures", cta: "বয়ান দেখুন" },
  },
  {
    label: "প্রশ্নোত্তর",
    href: "/qa",
    description: "বিজ্ঞ আলেমগণের শরয়ী সমাধান",
    columns: [
      {
        title: "বিষয়",
        links: [
          { label: "নামায ও পবিত্রতা", href: "/qa?category=salah-taharah" },
          { label: "বিবাহ ও পরিবার", href: "/qa?category=nikah-family" },
          { label: "আধুনিক মাসায়েল", href: "/qa?category=modern-masail" },
          { label: "আকিদা ও ঈমান", href: "/qa?category=aqidah-iman" },
        ],
      },
      {
        title: "আরও বিষয়",
        links: [
          { label: "রোযা", href: "/qa?category=sawm" },
          { label: "যাকাত", href: "/qa?category=zakat" },
          { label: "ক্রয়-বিক্রয়", href: "/qa?category=trade" },
          { label: "সব প্রশ্নোত্তর", href: "/qa" },
        ],
      },
    ],
    feature: { title: "আপনার প্রশ্ন আছে?", body: "নাম গোপন রেখে প্রশ্ন পাঠান – আলেমগণ কুরআন-সুন্নাহর আলোকে উত্তর দেবেন।", href: "/ask", cta: "প্রশ্ন করুন" },
  },
  {
    label: "প্রবন্ধ",
    href: "/articles",
    description: "গবেষণাধর্মী ও সহজবোধ্য প্রবন্ধ",
    columns: [
      {
        title: "বিষয়ভিত্তিক",
        links: [
          { label: "আকিদা ও ঈমান", href: "/articles?category=aqidah" },
          { label: "ফিকহ ও মাযহাব", href: "/articles?category=fiqh" },
          { label: "ইবাদত ও আমল", href: "/articles?category=ibadah" },
        ],
      },
      {
        title: "জীবন ও সমাজ",
        links: [
          { label: "আত্মশুদ্ধি", href: "/articles?category=tazkiyah" },
          { label: "পরিবার ও সমাজ", href: "/articles?category=family" },
          { label: "আধুনিক সমস্যা", href: "/articles?category=contemporary" },
        ],
      },
    ],
    feature: { title: "সব প্রবন্ধ", body: "নতুন প্রকাশিত প্রবন্ধগুলো এক জায়গায় পড়ুন।", href: "/articles", cta: "প্রবন্ধ পড়ুন" },
  },
  {
    label: "আমল ও টুলস",
    href: "/dua",
    description: "দৈনন্দিন আমলের সহায়ক",
    columns: [
      {
        title: "শিক্ষা ও আমল",
        links: [
          { label: "নামাজ শিক্ষা", href: "/salat", description: "ওযু থেকে সালাম, ধাপে ধাপে", icon: "🧎" },
          { label: "সুন্নাহ", href: "/sunnah", description: "দৈনন্দিন জীবনের সুন্নাত", icon: "🌿" },
          { label: "হজ্জ ও উমরা", href: "/hajj", description: "ইহরাম থেকে বিদায়ী তাওয়াফ", icon: "🕋" },
          { label: "নামাজের সময়", href: "/prayer-times", description: "আপনার এলাকার ওয়াক্ত", icon: "🕌" },
          { label: "দু'আ", href: "/dua", description: "কুরআন-হাদীসের দু'আ", icon: "🤲" },
        ],
      },
      {
        title: "হিসাব",
        links: [
          { label: "যাকাত ক্যালকুলেশন", href: "/zakat", description: "সহজে যাকাতের হিসাব", icon: "🧮" },
          { label: "মিরাছ ক্যালকুলেটর", href: "/mirath", description: "উত্তরাধিকার বণ্টন, হানাফি মতে", icon: "⚖️" },
          { label: "ডিজিটাল তাসবীহ", href: "/tasbih", description: "যিকির গণনা", icon: "📿" },
          { label: "কিবলা নির্ণয়", href: "/qibla", description: "কাবার দিক ও দূরত্ব", icon: "🧭" },
          { label: "অডিও-ভিডিও", href: "/lectures", description: "বয়ান, দরস, হামদ ও নাত", icon: "🎧" },
        ],
      },
    ],
  },
];
