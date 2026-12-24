"use client";
import { ErrorScreen } from "@/components/layout/error-screen";

/** Any other failure (also the site layout itself). */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="min-h-screen bg-[#eef1f3]">
      <header className="border-b bg-white px-4 py-3"><a href="/" className="inline-block">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/logo.svg" alt="যাদুল মুসলিম" className="h-10 w-auto" /></a></header>
      <ErrorScreen digest={error.digest} onRetry={() => { reset(); location.reload(); }} />
    </div>
  );
}
