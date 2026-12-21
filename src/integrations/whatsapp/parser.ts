import type {
  NormalizedWhatsAppMessage,
  NormalizedWhatsAppStatus,
  ParsedWhatsAppEvents,
  WhatsAppWebhookPayload,
} from "./types";

function extractMessageText(message: NonNullable<NonNullable<NonNullable<NonNullable<WhatsAppWebhookPayload["entry"]>[number]["changes"]>[number]["value"]>["messages"]>[number]): string {
  if (message.type === "text") return (message.text?.body || "").trim().slice(0, 4096);
  if (message.type === "button") return (message.button?.text || "").trim().slice(0, 500);
  if (message.type === "interactive") {
    return (
      message.interactive?.button_reply?.title ||
      message.interactive?.list_reply?.title ||
      ""
    )
      .trim()
      .slice(0, 500);
  }
  return `[${message.type || "mensagem"}]`;
}

/**
 * Pure parser converting a Meta Cloud API webhook payload into normalized CRM events.
 */
export function parseWhatsAppWebhook(payload: WhatsAppWebhookPayload): ParsedWhatsAppEvents {
  const messages: NormalizedWhatsAppMessage[] = [];
  const statuses: NormalizedWhatsAppStatus[] = [];

  if (payload?.object !== "whatsapp_business_account" || !Array.isArray(payload.entry)) {
    return { messages, statuses };
  }

  for (const entry of payload.entry) {
    for (const change of entry.changes || []) {
      if (change.field !== "messages" || !change.value) continue;
      const phoneNumberId = change.value.metadata?.phone_number_id || "";
      const contactMap = new Map<string, string>();

      for (const contact of change.value.contacts || []) {
        if (contact.wa_id) {
          contactMap.set(contact.wa_id, (contact.profile?.name || "").trim().slice(0, 120));
        }
      }

      for (const msg of change.value.messages || []) {
        if (!msg.id || !msg.from) continue;
        messages.push({
          messageId: msg.id,
          phoneNumberId,
          from: msg.from,
          contactName: contactMap.get(msg.from) || msg.from,
          type: msg.type || "unknown",
          text: extractMessageText(msg),
          timestamp: msg.timestamp || String(Math.floor(Date.now() / 1000)),
        });
      }

      for (const status of change.value.statuses || []) {
        if (!status.id || !status.status) continue;
        statuses.push({
          messageId: status.id,
          recipientId: status.recipient_id || "",
          status: status.status,
          timestamp: status.timestamp || String(Math.floor(Date.now() / 1000)),
        });
      }
    }
  }

  return { messages, statuses };
}
