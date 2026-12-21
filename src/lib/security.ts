import "server-only";
import crypto from "node:crypto";
import { getSupabaseAdmin } from "./supabase/admin";

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const memoryBuckets = new Map<string, { hits: number; resetAt: number }>();

export function verifyOrigin(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  const origin = req.headers.get("origin");
  if (!origin) {
    // Non-browser or same-origin requests without Origin header are allowed
    // only when Sec-Fetch-Site is not cross-site.
    return true;
  }

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const allowed = new Set<string>();
  try {
    allowed.add(new URL(req.url).origin);
  } catch {
    // ignore
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") || (process.env.NODE_ENV === "production" ? "https" : "http");
    try {
      allowed.add(new URL(`${proto}://${host.split(",")[0].trim()}`).origin);
    } catch {
      // ignore
    }
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowed.add(new URL(process.env.NEXT_PUBLIC_APP_URL).origin);
    } catch {
      // ignore
    }
  }

  return allowed.has(originUrl.origin);
}

export function sanitizeJson<T>(value: T, depth = 0): T {
  if (depth > 20) {
    throw new Error("Estrutura de dados muito profunda.");
  }
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeJson(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = sanitizeJson(val, depth + 1);
  }
  return clean as T;
}

export function hashIdentifier(value: string): string {
  const salt = process.env.AUDIT_HASH_SALT || process.env.NEXT_PUBLIC_SUPABASE_URL || "comuniclean-default-salt";
  return crypto.createHash("sha256").update(`${salt}:${value.trim().toLowerCase()}`).digest("hex");
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function safeRelativePath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://app.local");
    if (parsed.origin !== "https://app.local") return fallback;
    if (parsed.pathname === "/login" || parsed.pathname === "/auth/callback") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export async function enforceRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const keyHash = hashIdentifier(bucketKey);
  const admin = getSupabaseAdmin();

  if (admin) {
    try {
      const { data, error } = await admin.rpc("crm_check_rate_limit", {
        p_key_hash: keyHash,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      if (!error && typeof data === "boolean") {
        return data;
      }
    } catch {
      // Fall through to in-memory limiter if DB call fails transiently
    }
  }

  const now = Date.now();
  const existing = memoryBuckets.get(keyHash);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(keyHash, { hits: 1, resetAt: now + windowSeconds * 1000 });
    if (memoryBuckets.size > 5000) {
      for (const [k, v] of memoryBuckets.entries()) {
        if (v.resetAt <= now) memoryBuckets.delete(k);
      }
    }
    return true;
  }
  existing.hits += 1;
  return existing.hits <= limit;
}

export async function validatePdfUpload(file: unknown): Promise<ArrayBuffer> {
  if (!(file instanceof File)) {
    throw new Error("Envie um arquivo PDF válido.");
  }
  if (file.type !== "application/pdf") {
    throw new Error("Apenas arquivos PDF são aceitos.");
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Envie um PDF de até 5 MB.");
  }
  const buffer = await file.arrayBuffer();
  const header = new TextDecoder("ascii").decode(buffer.slice(0, 5));
  if (header !== "%PDF-") {
    throw new Error("O arquivo enviado não possui assinatura PDF válida.");
  }
  return buffer;
}
