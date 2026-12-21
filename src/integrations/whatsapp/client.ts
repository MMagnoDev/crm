import "server-only";
import type { WhatsAppConnectionResult } from "./types";

const GRAPH_VERSION = "v23.0";
const PHONE_ID_PATTERN = /^\d{5,30}$/;
const E164_DIGITS_PATTERN = /^[1-9]\d{9,14}$/;

function getConfig() {
  return {
    phoneId: process.env.WA_PHONE_ID || "",
    token: process.env.WA_TOKEN || "",
  };
}

/**
 * Validates access to the configured WhatsApp Business phone number (anti-SSRF).
 */
export async function verifyWhatsAppConnection(): Promise<WhatsAppConnectionResult> {
  const { phoneId, token } = getConfig();
  if (!token || !PHONE_ID_PATTERN.test(phoneId)) {
    return {
      connected: false,
      statusCode: 200,
      message:
        "Sem conexão. Configure o identificador do número (WA_PHONE_ID) e o token (WA_TOKEN) da Meta.",
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${phoneId}?fields=id,display_phone_number,verified_name`,
      {
        headers: { Authorization: `Bearer ${token}` },
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      }
    );
    const body = (await res.json()) as {
      id?: string;
      display_phone_number?: string;
      verified_name?: string;
    };

    if (res.ok && body.id === phoneId && body.display_phone_number) {
      const name = body.verified_name || "WhatsApp Business";
      return {
        connected: true,
        statusCode: 200,
        phoneNumber: body.display_phone_number,
        verifiedName: name,
        message: `Acesso validado · ${body.display_phone_number} · ${name}`,
      };
    }
  } catch {
    // Mask upstream network details
  }

  return {
    connected: false,
    statusCode: 502,
    message: "Falha na validação. Confira as permissões e as credenciais da Meta.",
  };
}

/**
 * Sends a plain text message via Meta Cloud API v23.0.
 * Ready to be wired into the Inbox composer once credentials are configured.
 */
export async function sendWhatsAppText(toRaw: string, text: string): Promise<{ messageId: string }> {
  const { phoneId, token } = getConfig();
  if (!token || !PHONE_ID_PATTERN.test(phoneId)) {
    throw new Error("WhatsApp Business API não está configurada no servidor.");
  }

  const to = toRaw.replace(/\D/g, "");
  if (!E164_DIGITS_PATTERN.test(to)) {
    throw new Error("Número de destino inválido.");
  }

  const cleanText = text.trim();
  if (!cleanText || cleanText.length > 4096) {
    throw new Error("A mensagem deve ter entre 1 e 4.096 caracteres.");
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body: cleanText },
    }),
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error("Não foi possível enviar a mensagem pelo WhatsApp.");
  }

  const data = (await res.json()) as { messages?: Array<{ id?: string }> };
  const messageId = data.messages?.[0]?.id;
  if (!messageId) {
    throw new Error("Resposta inesperada da API do WhatsApp.");
  }

  return { messageId };
}
