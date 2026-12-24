import { createHash } from 'node:crypto';
import { events } from '@/db/schema';

// The events primary key makes concurrent deliveries compete for one durable claim.
export async function claimDelivery(db: any, workspaceId: string, provider: string, deliveryId: string) {
  const id = createHash('sha256').update(JSON.stringify([workspaceId, provider, deliveryId])).digest('hex');
  const rows = await db.insert(events).values({
    id, workspaceId, eventType: 'WEBHOOK_RECEIVED', payloadJson: { provider, deliveryId },
  }).onConflictDoNothing().returning({ id: events.id });
  return rows.length === 1;
}
