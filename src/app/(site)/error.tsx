"use client";
import { ErrorScreen } from "@/components/layout/error-screen";

/** A page inside the site failed: keep the header and footer, explain, offer a retry. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorScreen digest={error.digest} onRetry={reset} />;
}
