import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { r2Env } from "@/lib/env";
import { safeEqual, sign } from "@/lib/auth/secret";
import type { MediaVisibility } from "./categories";

/**
 * Cloudflare R2 through Worker bindings (no access keys).
 * Only this file talks to R2; everything else goes through `media-service.ts`.
 *
 * Browser uploads and private downloads go through short-lived, HMAC-signed
 * URLs on our own domain (/api/r2/put, /api/r2/get) that stream to/from the
 * bucket – the same guarantees as S3 presigned URLs: fixed key, type and size.
 */

interface R2ObjectLike { size: number; httpMetadata?: { contentType?: string }; body?: ReadableStream; arrayBuffer(): Promise<ArrayBuffer> }
interface R2BucketLike {
  put(key: string, value: ReadableStream | ArrayBuffer | Uint8Array | string, opts?: { httpMetadata?: Record<string, string>; customMetadata?: Record<string, string> }): Promise<unknown>;
  get(key: string, opts?: { range?: { offset: number; length: number } }): Promise<(R2ObjectLike & { body: ReadableStream }) | null>;
  head(key: string): Promise<R2ObjectLike | null>;
  delete(key: string): Promise<void>;
}

async function bucket(name: string): Promise<R2BucketLike> {
  const { env } = await getCloudflareContext({ async: true });
  const e = env as Record<string, unknown>;
  const cfg = r2Env();
  const binding = name === cfg.R2_PRIVATE_BUCKET_NAME ? e.PRIVATE_BUCKET : name === cfg.R2_BUCKET_NAME ? e.MEDIA_BUCKET : null;
  if (!binding) throw new Error(`No R2 binding for bucket ${name}`);
  return binding as R2BucketLike;
}

/** Which bucket holds an object of the given visibility. */
export function bucketFor(visibility: MediaVisibility): { bucket: string; privateInSharedBucket: boolean } {
  const env = r2Env();
  if (visibility === "public") return { bucket: env.R2_BUCKET_NAME, privateInSharedBucket: false };
  if (env.R2_PRIVATE_BUCKET_NAME) return { bucket: env.R2_PRIVATE_BUCKET_NAME, privateInSharedBucket: false };
  return { bucket: env.R2_BUCKET_NAME, privateInSharedBucket: true };
}

/** Permanent URL on the public custom domain. Only valid for public objects. */
export function publicUrlFor(key: string): string {
  const base = r2Env().R2_PUBLIC_URL;
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function putObject(params: { bucket: string; key: string; body: Uint8Array; contentType: string; cacheControl?: string; metadata?: Record<string, string> }): Promise<void> {
  await (await bucket(params.bucket)).put(params.key, params.body, {
    httpMetadata: { contentType: params.contentType, ...(params.cacheControl ? { cacheControl: params.cacheControl } : {}) },
    customMetadata: params.metadata,
  });
}

// ── Signed upload/download URLs ──
export interface SignedPut { b: string; k: string; t: string; l: number; c: string; e: number }
export interface SignedGet { b: string; k: string; d: string; e: number }

const putPayload = (p: SignedPut) => [p.b, p.k, p.t, p.l, p.c, p.e].join("\n");
const getPayload = (p: SignedGet) => [p.b, p.k, p.d, p.e].join("\n");

export async function presignPut(params: { bucket: string; key: string; contentType: string; contentLength: number; cacheControl?: string; expiresIn?: number }): Promise<{ url: string; headers: Record<string, string>; expiresIn: number }> {
  const expiresIn = params.expiresIn ?? 600;
  const p: SignedPut = { b: params.bucket, k: params.key, t: params.contentType, l: params.contentLength, c: params.cacheControl ?? "", e: Math.floor(Date.now() / 1000) + expiresIn };
  const q = new URLSearchParams({ b: p.b, k: p.k, t: p.t, l: String(p.l), c: p.c, e: String(p.e), s: sign("r2-put", putPayload(p)) });
  return { url: `/api/r2/put?${q}`, headers: { "Content-Type": params.contentType }, expiresIn };
}

export async function presignGet(params: { bucket: string; key: string; expiresIn?: number; contentDisposition?: string }): Promise<string> {
  const p: SignedGet = { b: params.bucket, k: params.key, d: params.contentDisposition ?? "", e: Math.floor(Date.now() / 1000) + (params.expiresIn ?? 300) };
  const q = new URLSearchParams({ b: p.b, k: p.k, d: p.d, e: String(p.e), s: sign("r2-get", getPayload(p)) });
  return `/api/r2/get?${q}`;
}

export function verifySignedPut(q: URLSearchParams): SignedPut | null {
  const p: SignedPut = { b: q.get("b") ?? "", k: q.get("k") ?? "", t: q.get("t") ?? "", l: Number(q.get("l")), c: q.get("c") ?? "", e: Number(q.get("e")) };
  if (!p.b || !p.k || !Number.isFinite(p.l) || p.e < Date.now() / 1000) return null;
  return safeEqual(q.get("s") ?? "", sign("r2-put", putPayload(p))) ? p : null;
}

export function verifySignedGet(q: URLSearchParams): SignedGet | null {
  const p: SignedGet = { b: q.get("b") ?? "", k: q.get("k") ?? "", d: q.get("d") ?? "", e: Number(q.get("e")) };
  if (!p.b || !p.k || p.e < Date.now() / 1000) return null;
  return safeEqual(q.get("s") ?? "", sign("r2-get", getPayload(p))) ? p : null;
}

/** Streams a request body into the bucket (used by /api/r2/put). */
export async function putStream(p: SignedPut, body: ReadableStream): Promise<void> {
  await (await bucket(p.b)).put(p.k, body, { httpMetadata: { contentType: p.t, ...(p.c ? { cacheControl: p.c } : {}) } });
}

export async function getStream(bucketName: string, key: string) {
  return (await bucket(bucketName)).get(key);
}

export async function headObject(bucketName: string, key: string): Promise<{ size: number; contentType: string | undefined } | null> {
  const obj = await (await bucket(bucketName)).head(key);
  return obj ? { size: obj.size, contentType: obj.httpMetadata?.contentType } : null;
}

/** First `bytes` bytes of an object (for magic-byte verification). */
export async function readObjectHead(bucketName: string, key: string, bytes = 64): Promise<Uint8Array> {
  const obj = await (await bucket(bucketName)).get(key, { range: { offset: 0, length: bytes } });
  return obj ? new Uint8Array(await obj.arrayBuffer()) : new Uint8Array();
}

export async function deleteObject(bucketName: string, key: string): Promise<void> {
  await (await bucket(bucketName)).delete(key);
}
