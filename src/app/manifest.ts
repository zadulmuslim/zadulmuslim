import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.nameBn} – ${siteConfig.name}`,
    short_name: siteConfig.nameBn,
    description: `${siteConfig.tagline} – ${siteConfig.description}`,
    lang: "bn",
    start_url: "/",
    display: "standalone",
    background_color: "#eef1f3",
    theme_color: "#0b5f8a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
