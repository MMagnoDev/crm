export type WhatsAppConnectionResult = {
  connected: boolean;
  message: string;
  phoneNumber?: string;
  verifiedName?: string;
  statusCode: number;
};

export type WhatsAppWebhookPayload = {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        messaging_product?: string;
        metadata?: {
          display_phone_number?: string;
          phone_number_id?: string;
        };
        contacts?: Array<{
          wa_id?: string;
          profile?: { name?: string };
        }>;
        messages?: Array<{
          id?: string;
          from?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
          button?: { text?: string };
          interactive?: {
            type?: string;
            button_reply?: { title?: string };
            list_reply?: { title?: string };
          };
        }>;
        statuses?: Array<{
          id?: string;
          status?: string;
          timestamp?: string;
          recipient_id?: string;
        }>;
      };
    }>;
  }>;
};

export type NormalizedWhatsAppMessage = {
  messageId: string;
  phoneNumberId: string;
  from: string;
  contactName: string;
  type: string;
  text: string;
  timestamp: string;
};

export type NormalizedWhatsAppStatus = {
  messageId: string;
  recipientId: string;
  status: string;
  timestamp: string;
};

export type ParsedWhatsAppEvents = {
  messages: NormalizedWhatsAppMessage[];
  statuses: NormalizedWhatsAppStatus[];
};
