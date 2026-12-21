import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { enforceRateLimit, getClientIp, hashIdentifier, sanitizeJson } from "@/lib/security";
import { verifyWebhookChallenge, verifyWhatsAppSignature } from "@/integrations/whatsapp/security";
import { parseWhatsAppWebhook } from "@/integrations/whatsapp/parser";
import type { WhatsAppWebhookPayload } from "@/integrations/whatsapp/types";

export const dynamic = "force-dynamic";

const MAX_WEBHOOK_BYTES = 256 * 1024;

/**
 * Meta Cloud API Webhook verification handshake (GET).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const challenge = verifyWebhookChallenge(
    searchParams.get("hub.mode"),
    searchParams.get("hub.verify_token"),
    searchParams.get("hub.challenge")
  );

  if (!challenge) {
    return NextResponse.json({ error: "Verificação recusada." }, { status: 403 });
  }

  return new NextResponse(challenge, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Meta Cloud API Webhook ingestion (POST).
 * Strictly verifies X-Hub-Signature-256 (HMAC-SHA256) against raw request body.
 */
export async function POST(req: NextRequest) {
  const ipHash = hashIdentifier(getClientIp(req));
  if (!(await enforceRateLimit(`wa:webhook:${ipHash}`, 300, 60))) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (contentLength > MAX_WEBHOOK_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const rawBody = await req.text();
  if (rawBody.length > MAX_WEBHOOK_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const signature = req.headers.get("x-hub-signature-256");
  if (!verifyWhatsAppSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  let payload: WhatsAppWebhookPayload;
  try {
    payload = sanitizeJson(JSON.parse(rawBody)) as WhatsAppWebhookPayload;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const events = parseWhatsAppWebhook(payload);

  // Log receipt counts in audit_logs without storing raw PII until inbox sync is enabled.
  const admin = getSupabaseAdmin();
  if (admin && (events.messages.length > 0 || events.statuses.length > 0)) {
    try {
      await admin.rpc("crm_log_audit_service", {
        p_actor_id: null,
        p_actor_email: "whatsapp-webhook@sistema.local",
        p_action: "whatsapp.webhook_received",
        p_target_type: "webhook",
        p_target_id: null,
        p_ip_hash: ipHash,
        p_metadata: {
          messages: events.messages.length,
          statuses: events.statuses.length,
        },
      });
    } catch {
      // Never block Meta webhook acknowledgement (200 OK avoids retry storms)
    }
  }

  return NextResponse.json(
    { ok: true, received: events.messages.length, statuses: events.statuses.length },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
