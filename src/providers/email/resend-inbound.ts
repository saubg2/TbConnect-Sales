import {
  EmailInboundAdapter,
  InboundEvent,
  InboundMessage,
} from '../types';
import crypto from 'crypto';

export class ResendInboundAdapter implements EmailInboundAdapter {
  name = 'resend';

  constructor(private webhookSecret?: string) {
    this.webhookSecret = webhookSecret || process.env.RESEND_WEBHOOK_SECRET;
  }

  /**
   * Verifies Svix webhook signature and normalizes into InboundEvent
   */
  async verifyWebhook(rawBody: string, headers: Headers): Promise<InboundEvent> {
    const svixId = headers.get('svix-id') || headers.get('webhook-id');
    const svixTimestamp = headers.get('svix-timestamp') || headers.get('webhook-timestamp');
    const svixSignature = headers.get('svix-signature') || headers.get('webhook-signature');

    if (!this.webhookSecret || !svixId || !svixTimestamp || !svixSignature ||
        !/^\d+$/.test(svixTimestamp) || Math.abs(Date.now() / 1000 - Number(svixTimestamp)) > 300) {
      throw new Error('Invalid webhook credentials or timestamp');
    }
    const secret = Buffer.from(this.webhookSecret.replace(/^whsec_/, ''), 'base64');
    if (secret.length < 16) throw new Error('Invalid webhook secret');
    const expected = crypto.createHmac('sha256', secret)
      .update([svixId, svixTimestamp, rawBody].join('.')).digest();
    const verified = svixSignature.split(' ').some(entry => {
      const [version, value] = entry.split(',');
      if (version !== 'v1' || !value) return false;
      const supplied = Buffer.from(value, 'base64');
      return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
    });
    if (!verified) throw new Error('Invalid Resend webhook signature');

    const payload = JSON.parse(rawBody);
    if (typeof payload?.type !== 'string' || !payload.type || !payload.data) {
      throw new Error('Invalid Resend webhook payload');
    }
    const eventType = payload.type;
    const providerEventId = svixId;

    return {
      provider: 'resend',
      eventType,
      providerEventId,
      rawPayload: payload,
    };
  }

  /**
   * Normalizes an InboundEvent into an InboundMessage
   */
  async retrieveMessage(event: InboundEvent): Promise<InboundMessage> {
    const data = event.rawPayload?.data || event.rawPayload || {};

    const fromString = data.from || 'sender@external.com';
    let fromEmail = fromString;
    let fromName: string | undefined = undefined;

    const emailMatch = fromString.match(/^(.*?)<([^>]+)>$/);
    if (emailMatch) {
      fromName = emailMatch[1].trim();
      fromEmail = emailMatch[2].trim();
    }

    const toString = Array.isArray(data.to) ? data.to[0] : data.to || 'agent@workspace.local';

    return {
      provider: 'resend',
      providerMessageId: data.id || event.providerEventId,
      internetMessageId: data.headers?.['message-id'] || data.message_id,
      inReplyTo: data.headers?.['in-reply-to'] || data.in_reply_to,
      threadKey: data.headers?.['references'] || data.subject || 'default-thread',
      fromEmail: fromEmail.toLowerCase(),
      fromName,
      toEmail: toString.toLowerCase(),
      subject: data.subject || '',
      bodyText: data.text || data.html?.replace(/<[^>]+>/g, ' ') || '',
      bodyHtml: data.html,
      receivedAt: data.created_at ? new Date(data.created_at) : new Date(),
      headers: data.headers || {},
    };
  }
}
