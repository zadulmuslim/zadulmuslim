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
  { label: "নামাজের সময়", href: "/prayer-times", icon: "🕌" },
  { label: "নামাজ শিক্ষা", href: "/salat", icon: "🧎" },
  { label: "দু'আ ও যিকির", href: "/dua", icon: "🤲" },
  { label: "সুন্নাহ", href: "/sunnah", icon: "🌿" },
  { label: "সীরাত", href: "/seerah", icon: "🌙" },
  { label: "হজ্জ ও উমরা", href: "/hajj", icon: "🕋" },
  { label: "যাকাত", href: "/zakat", icon: "💰" },
  { label: "তাসবীহ", href: "/tasbih", icon: "📿" },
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
      { label: "অডিও-ভিডিও", href: "/lectures" },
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
      { label: "ইসলামিক নাম", href: "/names" },
      { label: "ইসলামী কুইজ", href: "/quiz" },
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
    description: "কুরআন, হাদীস, সীরাত ও জ্ঞানভান্ডার",
    columns: [
      {
        title: "মূল উৎস",
        links: [
          { label: "আল কুরআন", href: "/quran", description: "তিলাওয়াত, অনুবাদ ও তাফসীর", icon: "📖" },
          { label: "হাদীস", href: "/hadith", description: "কিতাব ও বিষয়ভিত্তিক হাদীস", icon: "📜" },
          { label: "সীরাত", href: "/seerah", description: "রাসূলুল্লাহ ﷺ-এর জীবনী", icon: "🌙" },
          { label: "জীবনী", href: "/biography", description: "সাহাবী, তাবেয়ী ও আলেমগণ", icon: "👤" },
          { label: "লাইব্রেরি", href: "/library", description: "বই ও রিসোর্স", icon: "📚" },
          { label: "অডিও-ভিডিও", href: "/lectures", description: "বয়ান, দরস, হামদ ও নাত", icon: "🎧" },
        ],
      },
    ],
  },
  {
    label: "শিক্ষা ও আমল",
    href: "/salat",
    description: "ইবাদত শিখুন, প্রতিদিনের আমল করুন",
    columns: [
      {
        title: "শিক্ষা ও আমল",
        links: [
          { label: "নামাজ শিক্ষা", href: "/salat", description: "ওযু থেকে সালাম, ধাপে ধাপে", icon: "🧎" },
          { label: "নামাজের সময়", href: "/prayer-times", description: "আপনার এলাকার ওয়াক্ত", icon: "🕌" },
          { label: "দু'আ ও যিকির", href: "/dua", description: "কুরআন-হাদীসের দু'আ", icon: "🤲" },
          { label: "সুন্নাহ", href: "/sunnah", description: "দৈনন্দিন জীবনের সুন্নাত", icon: "🌿" },
          { label: "হজ্জ ও উমরা", href: "/hajj", description: "ইহরাম থেকে বিদায়ী তাওয়াফ", icon: "🕋" },
        ],
      },
    ],
  },
  {
    label: "টুলস",
    href: "/zakat",
    description: "হিসাব ও দৈনন্দিন সহায়ক",
    columns: [
      {
        title: "টুলস",
        links: [
          { label: "যাকাত ক্যালকুলেটর", href: "/zakat", description: "সহজে যাকাতের হিসাব", icon: "🧮" },
          { label: "মিরাছ ক্যালকুলেটর", href: "/mirath", description: "উত্তরাধিকার বণ্টন, হানাফি মতে", icon: "⚖️" },
          { label: "ডিজিটাল তাসবীহ", href: "/tasbih", description: "যিকির গণনা", icon: "📿" },
          { label: "কিবলা নির্ণয়", href: "/qibla", description: "কাবার দিক ও দূরত্ব", icon: "🧭" },
          { label: "ইসলামিক নাম", href: "/names", description: "অর্থসহ ছেলে ও মেয়েদের নাম", icon: "👶" },
          { label: "ইসলামী কুইজ", href: "/quiz", description: "খেলতে খেলতে শিখুন", icon: "🎯" },
        ],
      },
    ],
  },
  {
    label: "প্রশ্নোত্তর ও প্রবন্ধ",
    href: "/qa",
    description: "আলেমগণের শরয়ী সমাধান ও লেখা",
    columns: [
      {
        title: "বিষয়",
        links: [
          { label: "সব প্রশ্নোত্তর", href: "/qa" },
          { label: "নামায ও পবিত্রতা", href: "/qa?category=salah-taharah" },
          { label: "বিবাহ ও পরিবার", href: "/qa?category=nikah-family" },
          { label: "আধুনিক মাসায়েল", href: "/qa?category=modern-masail" },
          { label: "আকিদা ও ঈমান", href: "/qa?category=aqidah-iman" },
          { label: "রোযা ও যাকাত", href: "/qa?category=sawm" },
          { label: "সব প্রবন্ধ", href: "/articles" },
          { label: "আত্মশুদ্ধি", href: "/articles?category=tazkiyah" },
          { label: "প্রশ্ন করুন", href: "/ask" },
        ],
      },
    ],
  },
];
