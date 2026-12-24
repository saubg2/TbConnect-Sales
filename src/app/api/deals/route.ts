import { validReferences } from '@/core/auth/references';
import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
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

export async function GET(req: Request) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  const db = await getDbAsync();
  const records = await db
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
    .where(eq(deals.workspaceId, workspaceId))
    .orderBy(desc(deals.updatedAt));

  return NextResponse.json({ deals: records });
}

export async function POST(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const body = await req.json();
    if (!String(body.name || '').trim()) {
      return NextResponse.json({ error: 'Deal name is required' }, { status: 400 });
    }

    const stage = String(body.stage || 'QUALIFICATION').toUpperCase();
    if (!validStages.includes(stage)) {
      return NextResponse.json({ error: 'Invalid deal stage' }, { status: 400 });
    }

    const probability = Number(body.probability || 0);
    if (probability < 0 || probability > 100) {
      return NextResponse.json({ error: 'Probability must be 0–100' }, { status: 400 });
    }

    const db = await getDbAsync();
    if (!await validReferences(db, workspaceId, body)) {
      return NextResponse.json({ error: 'Invalid workspace reference' }, { status: 400 });
    }
    const [deal] = await db.insert(deals).values({
      id: crypto.randomUUID(),
      workspaceId,
      owner: body.owner || 'saubconsulting',
      name: body.name.trim(),
      contactId: body.contactId || null,
      organizationId: body.organizationId || null,
      probability,
      stage,
      amount: body.amount ? Number(body.amount) : null,
      closingDate: body.closingDate ? new Date(body.closingDate) : null,
      description: body.description || null,
      rep: body.rep || null,
    }).returning();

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
      .where(eq(deals.id, deal.id))
      .limit(1);

    return NextResponse.json({ deal: dealWithJoins || deal }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
