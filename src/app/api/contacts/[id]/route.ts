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
    if (body.organisation !== undefined || body.organizationId !== undefined || body.country !== undefined) {
      const updateData: Record<string, any> = { updatedAt: new Date() };
      if (body.organisation !== undefined) updateData.organisation = body.organisation || null;
      if (body.organizationId !== undefined) updateData.organizationId = body.organizationId || null;
      if (body.country !== undefined) updateData.country = body.country || null;
      const [res] = await db
        .update(contacts)
        .set(updateData)
        .where(and(eq(contacts.id, params.id), eq(contacts.workspaceId, workspaceId)))
        .returning();
      updatedContact = res;
    }

    if (body.addProgress !== undefined || body.deleteProgressIndex !== undefined || body.factsJson !== undefined || body.summary !== undefined) {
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

      let currentFacts = Array.isArray(existingRel?.factsJson) ? [...(existingRel.factsJson as string[])] : [];

      if (body.addProgress) {
        const dateStr = body.addProgress.date ? String(body.addProgress.date).trim() : new Date().toISOString().slice(0, 10);
        const textStr = typeof body.addProgress === 'string' ? body.addProgress.trim() : String(body.addProgress.text || '').trim();
        if (textStr) {
          const entry = `[${dateStr}] ${textStr}`;
          currentFacts.push(entry);
        }
      }

      if (body.deleteProgressIndex !== undefined) {
        const idx = Number(body.deleteProgressIndex);
        currentFacts = currentFacts.filter((_, i) => i !== idx);
      }

      if (body.factsJson !== undefined && Array.isArray(body.factsJson)) {
        currentFacts = body.factsJson;
      }

      const updateRelData: Record<string, any> = {
        factsJson: currentFacts,
        updatedAt: new Date(),
      };
      if (body.summary !== undefined) updateRelData.summary = body.summary;
      if (body.stage !== undefined) updateRelData.stage = String(body.stage).toUpperCase();

      if (existingRel) {
        const [updatedRel] = await db
          .update(relationships)
          .set(updateRelData)
          .where(eq(relationships.id, existingRel.id))
          .returning();
        return NextResponse.json({ success: true, relationship: updatedRel, contact: updatedContact });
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
            stage: body.stage ? String(body.stage).toUpperCase() : 'NEW',
            summary: body.summary || null,
            factsJson: currentFacts,
          })
          .returning();
        return NextResponse.json({ success: true, relationship: newRel, contact: updatedContact });
      }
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
