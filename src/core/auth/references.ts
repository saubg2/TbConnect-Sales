import { and, eq } from 'drizzle-orm';
import { contacts, organizations, deals } from '@/db/schema';

export async function validReferences(db: any, workspaceId: string, body: Record<string, unknown>) {
  for (const [id, table] of [
    [body.contactId, contacts],
    [body.organizationId, organizations],
    [body.dealId, deals],
  ] as const) {
    if (id === undefined || id === null || id === '') continue;
    if (typeof id !== 'string') return false;
    const [row] = await db.select({ id: table.id }).from(table)
      .where(and(eq(table.id, id), eq(table.workspaceId, workspaceId))).limit(1);
    if (!row) return false;
  }
  return true;
}
