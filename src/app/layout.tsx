import type { Metadata, Viewport } from "next";
import "@fontsource/amiri/400.css";
import "@fontsource/noto-naskh-arabic/arabic-400.css";
import "@fontsource/amiri-quran/arabic-400.css";
import "@fontsource/noto-sans-bengali/bengali-400.css";
import "@fontsource/noto-sans-bengali/bengali-600.css";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-600.css";
import "./globals.css";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { TopLoader } from "@/components/layout/top-loader";
import { DialogProvider } from "@/components/ui/dialogs";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.nameBn} – ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.nameBn}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: ["যাদুল মুসলিম", "Zadulmuslim", "মাসআলা", "প্রশ্নোত্তর", "কুরআন", "হাদীস", "ফিকহ", "নামাজের সময়", "দু'আ", ...siteConfig.associatedPlatforms],
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  alternates: { canonical: "/" },
  // Search engines prefer a square favicon of at least 48 px; the SVG and PNGs cover every size.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.nameBn,
    title: `${siteConfig.nameBn} – ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [{ url: "/brand/logo.png", alt: `${siteConfig.nameBn} – ${siteConfig.tagline}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.nameBn} – ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b5f8a",
};

/** Tells search engines the site's name and logo (shown beside results). */
const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.nameBn,
  alternateName: [siteConfig.name, "Zadul Muslim"],
  url: siteConfig.url,
  logo: `${siteConfig.url}/icons/icon-512.png`,
  slogan: siteConfig.tagline,
  email: siteConfig.contact.email,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <head>
        {/* The Bengali text face, found before the CSS is parsed, so the first paint already uses it (no swap shift). */}
        <link rel="preload" href="/fonts/nsb-bengali-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/nsb-bengali-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-white focus:p-2">
          মূল বিষয়বস্তুতে যান
        </a>
        <Suspense fallback={null}>
          <TopLoader />
        </Suspense>
        <DialogProvider>{children}</DialogProvider>
      </body>
    </html>
  );
}
