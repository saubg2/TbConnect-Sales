import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { contacts, deals, organizations, relationships } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    const records = await db
      .select({
        id: contacts.id,
        name: contacts.name,
        emailNormalized: contacts.emailNormalized,
        organizationId: contacts.organizationId,
        organisation: contacts.organisation,
        organizationType: organizations.type,
        organizationWebsite: organizations.website,
        organizationAddress: organizations.address,
        organizationCountry: organizations.country,
        organizationOwner: organizations.owner,
        organizationPhone: organizations.phone,
        organizationNotes: organizations.notes,
        country: contacts.country,
        status: contacts.status,
        isSuppressed: contacts.isSuppressed,
        suppressionReason: contacts.suppressionReason,
        createdAt: contacts.createdAt,
        relationshipId: relationships.id,
        stage: relationships.stage,
        factsJson: relationships.factsJson,
        relationshipSummary: relationships.summary,
      })
      .from(contacts)
      .leftJoin(
        organizations,
        and(
          eq(organizations.id, contacts.organizationId),
          eq(organizations.workspaceId, workspaceId)
        )
      )
      .leftJoin(
        relationships,
        and(
          eq(relationships.contactId, contacts.id),
          eq(relationships.workspaceId, workspaceId)
        )
      )
      .where(eq(contacts.workspaceId, workspaceId))
      .orderBy(desc(contacts.updatedAt));

    const dealRecords = await db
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

    return NextResponse.json({ records, deals: dealRecords, total: records.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
