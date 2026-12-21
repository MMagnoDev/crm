import "server-only";
import crypto from "node:crypto";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the Meta Webhook GET challenge using constant-time comparison.
 */
export function verifyWebhookChallenge(
  mode: string | null,
  token: string | null,
  challenge: string | null,
  expectedToken = process.env.WA_WEBHOOK_VERIFY_TOKEN || ""
): string | null {
  if (!expectedToken || mode !== "subscribe" || !token || !challenge) {
    return null;
  }
  if (!safeCompare(token, expectedToken)) {
    return null;
  }
  // Meta sends a numeric/alphanumeric challenge string
  if (!/^[A-Za-z0-9._-]{1,256}$/.test(challenge)) {
    return null;
  }
  return challenge;
}

/**
 * Verifies Meta X-Hub-Signature-256 HMAC-SHA256 header against the raw request body.
 */
export function verifyWhatsAppSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret = process.env.WA_APP_SECRET || ""
): boolean {
  if (!appSecret || !signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const provided = signatureHeader.slice("sha256=".length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(provided)) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  return safeCompare(provided, expected);
}
