import { claimDelivery } from '@/core/auth/webhook';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { ResendInboundAdapter } from '@/providers/email/resend-inbound';
import { DeliveryEventsProcessor } from '@/core/campaigns/events-processor';
import { DecisionEngine } from '@/core/relationships/decision-engine';
import { getLLMProvider } from '@/providers/llm';

export async function POST(req: Request) {
  const workspaceId = process.env.RESEND_WEBHOOK_WORKSPACE_ID;
  if (!workspaceId || !process.env.RESEND_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 });
  }
  const adapter = new ResendInboundAdapter();
  const event = await adapter.verifyWebhook(await req.text(), req.headers).catch(() => null);
  if (!event) return NextResponse.json({ error: 'Invalid webhook' }, { status: 401 });

  try {
    const db = await getDbAsync();
    const result = await db.transaction(async (tx: any) => {
      if (!await claimDelivery(tx, workspaceId, 'resend', event.providerEventId)) return { duplicate: true };
      const decisionEngine = new DecisionEngine(tx, getLLMProvider());
      return new DeliveryEventsProcessor(tx, decisionEngine).processEvent(workspaceId, event);
    });
    return NextResponse.json({ success: true, result });
  } catch {
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
