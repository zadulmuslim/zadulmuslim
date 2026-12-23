import type { Metadata, Viewport } from "next";
import "@fontsource/noto-serif-bengali/400.css";
import "@fontsource/noto-serif-bengali/500.css";
import "@fontsource/noto-serif-bengali/600.css";
import "@fontsource/noto-serif-bengali/700.css";
import "@fontsource/amiri/400.css";
import "./globals.css";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { TopLoader } from "@/components/layout/top-loader";
import { DialogProvider } from "@/components/ui/dialogs";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.nameBn} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.nameBn}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: ["যাদুল মুসলিম", "Zadulmuslim", "মাসআলা", "প্রশ্নোত্তর", "কুরআন", "হাদীস", "ফিকহ", "নামাজের সময়", "দু'আ", ...siteConfig.associatedPlatforms],
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.nameBn,
    title: `${siteConfig.nameBn} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.nameBn} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0c3b5a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className="min-h-screen">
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
