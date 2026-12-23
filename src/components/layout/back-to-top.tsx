"use client";
import { ArrowUp } from "lucide-react";

export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs hover:border-primary hover:text-primary"
    >
      <ArrowUp className="size-3.5" aria-hidden /> উপরে যান
    </button>
  );
}
