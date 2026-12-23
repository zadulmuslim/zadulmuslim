import "server-only";
import { z } from "zod";

/**
 * Server-only environment, validated lazily and in independent groups so a
 * missing R2 value never breaks other features.
 * Nothing in this file may ever be imported by a client component.
 */

/** Thrown when a feature's configuration is missing; mapped to HTTP 503. */
export class ConfigError extends Error {
  constructor(
    public readonly feature: "r2",
    public readonly missing: string[],
  ) {
    super(`Missing configuration for ${feature}: ${missing.join(", ")}`);
    this.name = "ConfigError";
  }
}

function parseGroup<T extends z.ZodType>(feature: ConfigError["feature"], schema: T, input: Record<string, unknown>): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new ConfigError(feature, parsed.error.issues.map((i) => i.path.join(".")));
  return parsed.data;
}

const blank = (v: string | undefined) => (v ? v : undefined);

// ── Cloudflare R2 ──
const r2Schema = z.object({
  R2_BUCKET_NAME: z.string().min(1),
  R2_PUBLIC_URL: z.url().transform((v) => v.replace(/\/+$/, "")),
  /** Optional: a second bucket with NO public domain for private files (recommended). */
  R2_PRIVATE_BUCKET_NAME: z.string().min(1).optional(),
});
let r2Cache: z.infer<typeof r2Schema> | null = null;

export function r2Env() {
  return (r2Cache ??= parseGroup("r2", r2Schema, {
    R2_BUCKET_NAME: blank(process.env.R2_BUCKET_NAME),
    R2_PUBLIC_URL: blank(process.env.R2_PUBLIC_URL),
    R2_PRIVATE_BUCKET_NAME: blank(process.env.R2_PRIVATE_BUCKET_NAME),
  }));
}

/** Optional secret for the scheduled cleanup endpoint (null if unset). */
export function cronSecret(): string | null {
  const v = process.env.CRON_SECRET;
  return v && v.length >= 16 ? v : null;
}
