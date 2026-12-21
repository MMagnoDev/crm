import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  enforceRateLimit,
  getClientIp,
  hashIdentifier,
  sanitizeJson,
  verifyOrigin,
} from "@/lib/security";
import { processAction } from "@/repositories/crm.repository.mjs";
import { ages, brands, interests, revenueBands } from "@/domain/capture.mjs";
import { contactKey } from "@/domain/operation.mjs";

export const dynamic = "force-dynamic";

const captureSchema = z
  .object({
    action: z.literal("capture").optional(),
    brand: z.enum(brands as [string, ...string[]]),
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(10).max(22),
    company: z.string().trim().max(120).optional().default(""),
    instagram: z.string().trim().max(120).optional().default(""),
    segment: z.string().trim().max(120).optional().default(""),
    age: z
      .string()
      .trim()
      .refine((v) => v === "" || ages.includes(v), "Confira o tempo de mercado.")
      .optional()
      .default(""),
    product: z.string().trim().refine((v) => interests.includes(v), "Selecione um serviço."),
    message: z.string().trim().max(1500).optional().default(""),
    revenueBand: z
      .string()
      .trim()
      .refine((v) => revenueBands.includes(v), "Selecione a faixa de faturamento mensal."),
    allowed: z.literal(true, {
      errorMap: () => ({ message: "Autorize o contato para enviar." }),
    }),
    campaign: z.string().trim().max(120).optional().default(""),
    requestId: z.string().uuid(),
    // Anti-bot fields
    website_url: z.string().max(200).optional().default(""),
    startedAt: z.number().finite().int().positive().optional(),
  })
  .strict();

function jsonRes(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) {
    return jsonRes({ error: "Origem não permitida." }, 403);
  }

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.startsWith("application/json")) {
    return jsonRes({ error: "Formato inválido." }, 415);
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (contentLength > 16 * 1024) {
    return jsonRes({ error: "Envio muito grande." }, 413);
  }

  const ipHash = hashIdentifier(getClientIp(req));
  if (!(await enforceRateLimit(`capture:ip:${ipHash}`, 5, 15 * 60))) {
    return jsonRes({ error: "Limite de envios atingido. Tente novamente em alguns minutos." }, 429);
  }

  let parsedBody: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 16 * 1024) {
      return jsonRes({ error: "Envio muito grande." }, 413);
    }
    parsedBody = sanitizeJson(JSON.parse(raw));
  } catch {
    return jsonRes({ error: "Dados inválidos." }, 400);
  }

  const validation = captureSchema.safeParse(parsedBody);
  if (!validation.success) {
    const firstMsg = validation.error.issues[0]?.message || "Confira os dados e tente novamente.";
    return jsonRes({ error: firstMsg }, 400);
  }

  const data = validation.data;

  // Honeypot trap: silently accept bot submissions without persisting
  if (data.website_url && data.website_url.trim().length > 0) {
    return jsonRes({ ok: true });
  }

  // Minimum fill time trap (reject instant automated submissions < 2s)
  if (typeof data.startedAt === "number") {
    const elapsed = Date.now() - data.startedAt;
    if (elapsed >= 0 && elapsed < 2000) {
      return jsonRes({ ok: true });
    }
  }

  const normalizedPhone = contactKey(data.phone);
  if (!/^[1-9]\d{9,10}$/.test(normalizedPhone)) {
    return jsonRes({ error: "Informe o telefone com DDD." }, 400);
  }

  // Secondary rate limit per phone hash (prevents spam floods targeting one victim)
  const phoneHash = hashIdentifier(`phone:${normalizedPhone}`);
  if (!(await enforceRateLimit(`capture:phone:${phoneHash}`, 3, 60 * 60))) {
    return jsonRes({ error: "Recebemos um pedido recente para este número. Nossa equipe retornará em breve." }, 429);
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return jsonRes(
      { error: "Captação temporariamente indisponível. Configure SUPABASE_SECRET_KEY no servidor." },
      503
    );
  }

  try {
    const captureActor = {
      email: "captacao@sistema.local",
      name: "Captação pública",
      role: "SDR",
      active: true,
    };

    const result = (await processAction(admin, captureActor, {
      action: "capture",
      brand: data.brand,
      name: data.name,
      phone: data.phone,
      company: data.company,
      instagram: data.instagram,
      segment: data.segment,
      age: data.age,
      product: data.product,
      message: data.message,
      revenueBand: data.revenueBand,
      allowed: true,
      campaign: data.campaign,
      requestId: data.requestId,
    })) as { ok?: boolean; id?: string; error?: string };

    if (result?.ok) {
      await admin.rpc("crm_log_audit_service", {
        p_actor_id: null,
        p_actor_email: "captacao@sistema.local",
        p_action: "capture.created",
        p_target_type: "record",
        p_target_id: result.id || data.requestId,
        p_ip_hash: ipHash,
        p_metadata: { brand: data.brand, product: data.product, campaign: data.campaign || null },
      });
      // Return minimal response — never leak existing record IDs or team details
      return jsonRes({ ok: true });
    }

    return jsonRes({ error: "Não foi possível registrar o pedido agora." }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    // Never leak whether a contact already exists in the CRM (anti-enumeration)
    if (/oportunidade ativa|cadastrado|descadastro/i.test(msg)) {
      await admin.rpc("crm_log_audit_service", {
        p_actor_id: null,
        p_actor_email: "captacao@sistema.local",
        p_action: "capture.duplicate_suppressed",
        p_target_type: "contact",
        p_target_id: phoneHash.slice(0, 16),
        p_ip_hash: ipHash,
        p_metadata: { brand: data.brand },
      });
      return jsonRes({ ok: true });
    }
    return jsonRes({ error: "Confira os dados informados e tente novamente." }, 400);
  }
}
