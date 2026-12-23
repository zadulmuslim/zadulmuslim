"use client";
import { useEffect, useState } from "react";
import { hijriBn } from "@/lib/hijri";

/** Today's Hijri and Gregorian date in Bengali (rendered in the browser so it is always current). */
export function HijriDate({ className }: { className?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    try {
      const now = new Date();
      const greg = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
      setText(`${hijriBn(now)}, ${greg}`);
    } catch {
      setText(null);
    }
  }, []);
  if (!text) return null;
  return <p className={className}>{text}</p>;
}
