"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/storage/categories";

/**
 * Who is looking at the public site — read in the browser (via /api/me) so
 * public pages stay cacheable. Loaded once, and again on account/auth pages.
 */
export interface Viewer {
  status: "loading" | "anonymous" | "signed-in";
  name?: string;
  email?: string;
  avatarUrl?: string | null;
  role?: UserRole;
}

const ViewerContext = createContext<Viewer>({ status: "loading" });
export const useViewer = () => useContext(ViewerContext);

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const [viewer, setViewer] = useState<Viewer>({ status: "loading" });
  const pathname = usePathname();
  const loaded = useRef(false);

  useEffect(() => {
    // Load once, and again on account/auth pages where the session or profile can change.
    const refresh = !loaded.current || /^\/(account|login|signup|reset-password|admin)/.test(pathname);
    if (!refresh) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
        const data = (await res.json()) as Viewer;
        if (!cancelled) {
          loaded.current = true;
          setViewer(data.status === "signed-in" ? data : { status: "anonymous" });
        }
      } catch {
        if (!cancelled) setViewer({ status: "anonymous" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return <ViewerContext.Provider value={viewer}>{children}</ViewerContext.Provider>;
}

export function Avatar({ viewer, size = 32, className = "" }: { viewer: Viewer; size?: number; className?: string }) {
  const initial = (viewer.name ?? viewer.email ?? "?").trim().charAt(0).toUpperCase();
  return viewer.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={viewer.avatarUrl}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 rounded-full border-2 border-accent object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className={`grid shrink-0 place-items-center rounded-full border-2 border-accent bg-primary font-bold text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initial}
    </span>
  );
}
