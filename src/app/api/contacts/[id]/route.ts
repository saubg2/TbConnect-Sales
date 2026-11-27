import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { ContactService } from '@/core/contacts/service';
import { contacts, relationships, agents } from '@/db/schema';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId') || 'ws_default';

    const db = await getDbAsync();
    const service = new ContactService(db);
    const profile = await service.getContactFullProfile(workspaceId, params.id);

    return NextResponse.json(profile);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const workspaceId = body.workspaceId || 'ws_default';
    const db = await getDbAsync();
    const service = new ContactService(db);

    if (body.isSuppressed !== undefined) {
      const updated = await service.setSuppression({
        workspaceId,
        contactId: params.id,
        isSuppressed: body.isSuppressed,
        reason: body.suppressionReason || body.reason,
        userId: body.userId || 'operator',
      });
      return NextResponse.json({ contact: updated });
    }

    let updatedContact: any = null;
    if (body.organisation !== undefined || body.organizationId !== undefined) {
      const updateData: Record<string, any> = { updatedAt: new Date() };
      if (body.organisation !== undefined) updateData.organisation = body.organisation || null;
      if (body.organizationId !== undefined) updateData.organizationId = body.organizationId || null;
      const [res] = await db
        .update(contacts)
        .set(updateData)
        .where(and(eq(contacts.id, params.id), eq(contacts.workspaceId, workspaceId)))
        .returning();
      updatedContact = res;
    }

    if (body.stage !== undefined) {
      const stage = String(body.stage).toUpperCase();
      const [existingRel] = await db
        .select()
        .from(relationships)
        .where(
          and(
            eq(relationships.contactId, params.id),
            eq(relationships.workspaceId, workspaceId)
          )
        )
        .limit(1);

      if (existingRel) {
        const [updatedRel] = await db
          .update(relationships)
          .set({ stage, updatedAt: new Date() })
          .where(eq(relationships.id, existingRel.id))
          .returning();
        return NextResponse.json({ success: true, relationship: updatedRel });
      } else {
        const [agent] = await db
          .select()
          .from(agents)
          .where(eq(agents.workspaceId, workspaceId))
          .limit(1);

        const [newRel] = await db
          .insert(relationships)
          .values({
            id: crypto.randomUUID(),
            workspaceId,
            contactId: params.id,
            agentId: agent ? agent.id : 'agent_default',
            stage,
          })
          .returning();
        return NextResponse.json({ success: true, relationship: newRel, contact: updatedContact });
      }
    }

    if (updatedContact) {
      return NextResponse.json({ success: true, contact: updatedContact });
    }

    return NextResponse.json({ error: 'No valid patch parameters provided' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
