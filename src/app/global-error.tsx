"use client";
import "./globals.css";
import { ErrorScreen } from "@/components/layout/error-screen";

/** Last resort when even the root layout fails: a complete page of its own. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="bn">
      <body style={{ margin: 0, background: "#eef1f3", fontFamily: '"Noto Serif Bengali","Noto Sans Bengali",Georgia,serif' }}>
        <header style={{ background: "#fff", borderBottom: "1px solid #dfe6eb", padding: "12px 16px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}<a href="/"><img src="/brand/logo.svg" alt="যাদুল মুসলিম" style={{ height: 40 }} /></a>
        </header>
        <ErrorScreen digest={error.digest} onRetry={() => location.reload()} />
      </body>
    </html>
  );
}
