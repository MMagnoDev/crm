import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  enforceRateLimit,
  getClientIp,
  hashIdentifier,
  sanitizeJson,
  validatePdfUpload,
  verifyOrigin,
} from "@/lib/security";
import { identity, snapshot, processAction } from "@/lib/team.mjs";
import { planHistory } from "@/lib/plan-store.mjs";
import { check } from "@/lib/commercial.mjs";
import { documents, canReadContract } from "@/lib/billing.mjs";
import { meetingData, saveReview } from "@/lib/review-store.mjs";

export const dynamic = "force-dynamic";

const CONTRACT_BUCKET = "contracts";

const AUDITED_ACTIONS = new Set([
  "member",
  "remove",
  "goal",
  "eligible",
  "operation",
  "playbook",
  "catalog",
  "cadence",
  "serviceRules",
  "prospectOrigins",
  "turnRules",
  "schedule21",
  "contract",
  "meetingWeights",
  "meetingScript",
  "meetingSimulation",
  "meetingMaterial",
  "plan",
  "roadmap",
  "win",
  "lost",
  "reopen",
]);

const LEADER_ONLY_ACTIONS = new Set([
  "meetingWeights",
  "meetingSimulation",
  "meetingMaterial",
  "meetingScript",
  "turnRules",
  "prospectOrigins",
  "serviceRules",
  "plan",
  "roadmap",
]);

function jsonRes(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function resolveMember() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { supabase, member: null };

  const admin = getSupabaseAdmin();
  const member = await identity(supabase, user, process.env, admin);
  return { supabase, member };
}

function parseBody(body: unknown) {
  return typeof body === "string" ? JSON.parse(body) : (body as Record<string, unknown>);
}

async function logSafeAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  action: string,
  targetType: string,
  targetId: string | null,
  req: Request,
  metadata: Record<string, unknown> = {}
) {
  try {
    await supabase.rpc("crm_log_audit", {
      p_action: action,
      p_target_type: targetType,
      p_target_id: targetId,
      p_ip_hash: hashIdentifier(getClientIp(req)),
      p_metadata: metadata,
    });
  } catch {
    // Audit failure must never break the response
  }
}

export async function GET(req: NextRequest) {
  const ipHash = hashIdentifier(getClientIp(req));
  if (!(await enforceRateLimit(`crm:get:${ipHash}`, 180, 60))) {
    return jsonRes({ error: "Muitas requisições. Aguarde um instante." }, 429);
  }

  const { supabase, member: u } = await resolveMember();
  if (!u) return jsonRes({ error: "Entre com uma conta autorizada." }, 403);

  const searchParams = new URL(req.url).searchParams;

  // WhatsApp connection test (leader only, anti-SSRF numeric ID check)
  if (searchParams.has("whatsapp")) {
    if (u.role !== "Liderança") return jsonRes({ error: "Acesso restrito." }, 403);
    const phoneId = process.env.WA_PHONE_ID || "";
    const token = process.env.WA_TOKEN || "";
    if (!token || !/^\d{5,30}$/.test(phoneId)) {
      return jsonRes({
        message: "Sem conexão. Configure o identificador do número (WA_PHONE_ID) e o token (WA_TOKEN) da Meta.",
      });
    }
    try {
      const r = await fetch(
        `https://graph.facebook.com/v23.0/${phoneId}?fields=id,display_phone_number,verified_name`,
        {
          headers: { Authorization: `Bearer ${token}` },
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        }
      );
      const v = (await r.json()) as { id?: string; display_phone_number?: string; verified_name?: string };
      if (r.ok && v.id === phoneId && v.display_phone_number) {
        return jsonRes({
          message: `Acesso validado · ${v.display_phone_number} · ${v.verified_name || "WhatsApp Business"}`,
        });
      }
    } catch {
      // Mask internal network errors
    }
    return jsonRes({ message: "Falha na validação. Confira as permissões e as credenciais da Meta." }, 502);
  }

  // Implementation plan history
  const task = searchParams.get("planHistory");
  if (task) {
    try {
      return jsonRes(await planHistory(supabase, task));
    } catch {
      return jsonRes({ error: "Não foi possível consultar o histórico." }, 400);
    }
  }

  // Private contract download via Supabase Storage
  const id = searchParams.get("contract");
  if (id) {
    if (id.length > 80) return jsonRes({ error: "Contrato indisponível." }, 400);
    const { data: row, error } = await supabase
      .from("records")
      .select("body")
      .eq("id", id)
      .maybeSingle();
    if (error || !row) return jsonRes({ error: "Contrato indisponível." }, 404);

    const d = parseBody(row.body);
    if (!d?.contract || !canReadContract(d, u)) {
      return jsonRes({ error: "Contrato indisponível." }, 403);
    }

    const versions = documents(d) as Array<{ key: string; stamp: string; by: string }>;
    const requested = searchParams.get("version");
    const version = requested === null ? versions.length : Number(requested);
    if (!Number.isInteger(version) || version < 1 || version > versions.length) {
      return jsonRes({ error: "Versão indisponível." }, 404);
    }

    const storageKey = versions[version - 1].key;
    if (!/^contratos\/[0-9a-fA-F-]{36}\.pdf$/.test(storageKey)) {
      return jsonRes({ error: "Arquivo indisponível." }, 404);
    }

    const { data: fileBlob, error: dlErr } = await supabase.storage
      .from(CONTRACT_BUCKET)
      .download(storageKey);
    if (dlErr || !fileBlob) return jsonRes({ error: "Arquivo indisponível." }, 404);

    await logSafeAudit(supabase, "contract.download", "record", id, req, { version });

    const arrayBuffer = await fileBlob.arrayBuffer();
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Contrato-v${version}.pdf"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Full CRM snapshot (RLS-enforced)
  try {
    const data = await snapshot(supabase, u);
    const deals = data.deals as Array<Record<string, unknown>>;
    data.meetingData = await meetingData(supabase, u, deals);

    for (const d of deals) {
      const versions = canReadContract(d, u)
        ? (documents(d) as Array<{ stamp: string; by: string }>)
        : [];
      d.contractVersions = versions.map(({ stamp, by }) => ({ stamp, by }));
      d.contract = versions.length > 0;
    }

    if (u.role !== "Liderança") {
      const settings = data.settings as Record<string, string>;
      for (const k of Object.keys(settings)) {
        if (k.startsWith("presence.") && k !== `presence.${u.email}`) {
          delete settings[k];
        }
      }
    }

    return jsonRes(data);
  } catch {
    return jsonRes({ error: "Não foi possível carregar os dados." }, 500);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) {
    return jsonRes({ error: "Origem da requisição não permitida." }, 403);
  }

  const { supabase, member: u } = await resolveMember();
  if (!u) return jsonRes({ error: "Acesso restrito." }, 403);

  const ipHash = hashIdentifier(getClientIp(req));
  if (!(await enforceRateLimit(`crm:post:${u.email}:${ipHash}`, 90, 60))) {
    return jsonRes({ error: "Muitas operações em sequência. Aguarde um instante." }, 429);
  }

  let storageKey: string | null = null;
  try {
    const contentType = req.headers.get("content-type") || "";
    let a: Record<string, unknown>;

    if (contentType.startsWith("multipart/form-data")) {
      const contentLength = Number(req.headers.get("content-length") || "0");
      check(contentLength <= 6 * 1024 * 1024, "Envie um PDF de até 5 MB.");
      const form = await req.formData();
      const file = form.get("file");
      const dealId = String(form.get("id") || "");
      const rev = String(form.get("revision") || "");
      check(dealId.length > 0 && dealId.length <= 80, "Oportunidade inválida.");

      const pdfBuffer = await validatePdfUpload(file);
      storageKey = `contratos/${crypto.randomUUID()}.pdf`;

      const { error: uploadErr } = await supabase.storage
        .from(CONTRACT_BUCKET)
        .upload(storageKey, pdfBuffer, {
          contentType: "application/pdf",
          upsert: false,
          cacheControl: "0",
        });
      if (uploadErr) {
        storageKey = null;
        throw new Error("Não foi possível armazenar o contrato.");
      }

      a = { action: "contract", id: dealId, revision: rev };
    } else {
      check(contentType.startsWith("application/json"), "Formato inválido.");
      const rawText = await req.text();
      check(rawText.length <= 512 * 1024, "Requisição muito grande.");
      const parsed = JSON.parse(rawText);
      check(parsed && typeof parsed === "object" && !Array.isArray(parsed), "Corpo inválido.");
      a = sanitizeJson(parsed as Record<string, unknown>);
    }

    const actionName = String(a.action || "");
    if (actionName === "capture") {
      return jsonRes({ error: "Use o endpoint de captação." }, 400);
    }

    if (LEADER_ONLY_ACTIONS.has(actionName) && u.role !== "Liderança") {
      if (storageKey) await supabase.storage.from(CONTRACT_BUCKET).remove([storageKey]);
      return jsonRes(
        {
          error:
            actionName === "plan" || actionName === "roadmap"
              ? "Apenas a liderança pode editar o plano."
              : "Acesso restrito.",
        },
        actionName === "roadmap" ? 400 : 403
      );
    }

    if (["meetingWeights", "meetingSimulation", "meetingMaterial", "meetingScript"].includes(actionName)) {
      const reviewRes = await saveReview(supabase, u, a);
      await logSafeAudit(supabase, actionName, "review", String(a.id || a.month || "script"), req);
      return jsonRes(reviewRes);
    }

    const result = (await processAction(supabase, u, a, storageKey)) as {
      ok?: boolean;
      conflict?: boolean;
      id?: string;
      error?: string;
    };

    if (result.conflict && storageKey) {
      await supabase.storage.from(CONTRACT_BUCKET).remove([storageKey]);
      storageKey = null;
    }

    if (!result.conflict && AUDITED_ACTIONS.has(actionName)) {
      await logSafeAudit(
        supabase,
        actionName,
        a.id ? "record" : "setting",
        String(a.id || a.email || a.step || actionName),
        req
      );
    }

    return jsonRes(result, result.conflict ? 409 : 200);
  } catch (e) {
    if (storageKey) {
      await supabase.storage.from(CONTRACT_BUCKET).remove([storageKey]).catch(() => {});
    }
    const msg = e instanceof Error ? e.message : "Erro ao processar a solicitação.";
    const safeMsg = /postgres|pgrst|supabase|sqlite|d1_error|r2_|jwt|permission denied|violates/i.test(msg)
      ? "Conflito ao salvar. Confira os dados, atualize e tente novamente."
      : msg;
    return jsonRes({ error: safeMsg }, 400);
  }
}
