import { validReferences } from '@/core/auth/references';
import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { deals, contacts, organizations } from '@/db/schema';
const validStages = [
  'QUALIFICATION',
  'OUTREACH',
  'NEEDS_ANALYSIS',
  'FIRST_CALL',
  'DEMO_DONE',
  'OBJECTIONS_HANDLED',
  'PROPOSAL_PRICE_QUOTE',
  'PROPOSAL',
  'NEGOTIATION_REVIEW',
  'CLOSED_WON',
  'CLOSED_LOST',
  'NEW',
  'ENGAGED',
  'PROPOSAL',
  'NEGOTIATING',
  'COMPLETED',
  'STALLED',
  'OPTED_OUT',
];

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    const [record] = await db
      .select({
        id: deals.id,
        workspaceId: deals.workspaceId,
        owner: deals.owner,
        name: deals.name,
        contactId: deals.contactId,
        organizationId: deals.organizationId,
        probability: deals.probability,
        stage: deals.stage,
        amount: deals.amount,
        closingDate: deals.closingDate,
        description: deals.description,
        rep: deals.rep,
        createdAt: deals.createdAt,
        updatedAt: deals.updatedAt,
        contactName: contacts.name,
        organizationName: organizations.name,
      })
      .from(deals)
      .leftJoin(contacts, and(eq(contacts.id, deals.contactId), eq(contacts.workspaceId, deals.workspaceId)))
      .leftJoin(organizations, and(eq(organizations.id, deals.organizationId), eq(organizations.workspaceId, deals.workspaceId)))
      .where(and(eq(deals.id, params.id), eq(deals.workspaceId, workspaceId)))
      .limit(1);

    if (!record) {
      return NextResponse.json({ error: 'Deal not found' }, { status: 404 });
    }

    return NextResponse.json({ deal: record });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const body = await req.json();
    const db = await getDbAsync();
    if (!await validReferences(db, workspaceId, body)) {
      return NextResponse.json({ error: 'Invalid workspace reference' }, { status: 400 });
    }

    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (body.name !== undefined) {
      if (!String(body.name || '').trim()) {
        return NextResponse.json({ error: 'Deal name cannot be empty' }, { status: 400 });
      }
      updateData.name = body.name.trim();
    }

    if (body.stage !== undefined) {
      const stage = String(body.stage).toUpperCase();
      if (!validStages.includes(stage)) {
        return NextResponse.json({ error: 'Invalid deal stage' }, { status: 400 });
      }
      updateData.stage = stage;
    }

    if (body.amount !== undefined) {
      updateData.amount = body.amount === null || body.amount === '' ? null : Number(body.amount);
    }

    if (body.probability !== undefined) {
      const probability = Number(body.probability || 0);
      if (probability < 0 || probability > 100) {
        return NextResponse.json({ error: 'Probability must be 0–100' }, { status: 400 });
      }
      updateData.probability = probability;
    }

    if (body.closingDate !== undefined) {
      updateData.closingDate = body.closingDate ? new Date(body.closingDate) : null;
    }

    if (body.description !== undefined) {
      updateData.description = body.description || null;
    }

    if (body.addNote !== undefined) {
      const dateStr = body.addNote.date ? String(body.addNote.date).trim() : new Date().toISOString().slice(0, 10);
      const textStr = typeof body.addNote === 'string' ? body.addNote.trim() : String(body.addNote.text || '').trim();
      if (textStr) {
        const [currentDeal] = await db.select({ description: deals.description }).from(deals).where(and(eq(deals.id, params.id), eq(deals.workspaceId, workspaceId))).limit(1);
        const prevDesc = currentDeal?.description ? currentDeal.description.trim() + '\n' : '';
        updateData.description = `${prevDesc}[${dateStr}] ${textStr}`;
      }
    }

    if (body.contactId !== undefined) {
      updateData.contactId = body.contactId || null;
    }

    if (body.organizationId !== undefined) {
      updateData.organizationId = body.organizationId || null;
    }

    if (body.owner !== undefined) {
      updateData.owner = body.owner || 'saubconsulting';
    }

    if (body.rep !== undefined) {
      updateData.rep = body.rep || null;
    }

    const [updated] = await db
      .update(deals)
      .set(updateData)
      .where(and(eq(deals.id, params.id), eq(deals.workspaceId, workspaceId)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Deal not found or unauthorized' }, { status: 404 });
    }

    // Fetch joined details
    const [dealWithJoins] = await db
      .select({
        id: deals.id,
        workspaceId: deals.workspaceId,
        owner: deals.owner,
        name: deals.name,
        contactId: deals.contactId,
        organizationId: deals.organizationId,
        probability: deals.probability,
        stage: deals.stage,
        amount: deals.amount,
        closingDate: deals.closingDate,
        description: deals.description,
        rep: deals.rep,
        createdAt: deals.createdAt,
        updatedAt: deals.updatedAt,
        contactName: contacts.name,
        organizationName: organizations.name,
      })
      .from(deals)
      .leftJoin(contacts, and(eq(contacts.id, deals.contactId), eq(contacts.workspaceId, deals.workspaceId)))
      .leftJoin(organizations, and(eq(organizations.id, deals.organizationId), eq(organizations.workspaceId, deals.workspaceId)))
      .where(eq(deals.id, updated.id))
      .limit(1);

    return NextResponse.json({ deal: dealWithJoins || updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await authorize(req, 'owner');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();

    await db
      .delete(deals)
      .where(and(eq(deals.id, params.id), eq(deals.workspaceId, workspaceId)));

    return NextResponse.json({ success: true, id: params.id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
