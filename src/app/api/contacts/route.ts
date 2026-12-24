import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { ContactService } from '@/core/contacts/service';
import { contacts, organizations } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { classifyOrganizationType } from '@/core/organizations/classify';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const isSuppressed = searchParams.has('isSuppressed')
      ? searchParams.get('isSuppressed') === 'true'
      : undefined;

    const db = await getDbAsync();
    const service = new ContactService(db);
    const result = await service.listContacts({
      workspaceId,
      search,
      isSuppressed,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const body = await req.json();
    const emailNormalized = body.email.trim().toLowerCase();

    const db = await getDbAsync();

    // Deduplication check
    const [existing] = await db
      .select()
      .from(contacts)
      .where(and(eq(contacts.workspaceId, workspaceId), eq(contacts.emailNormalized, emailNormalized)))
      .limit(1);

    if (existing) {
      return NextResponse.json({ error: 'Contact with this email already exists in workspace' }, { status: 409 });
    }

    const organizationName = body.organisation?.trim() || null;
    let organizationId: string | null = null;
    if (organizationName) {
      const [organization] = await db.insert(organizations).values({
        id: crypto.randomUUID(),
        workspaceId,
        name: organizationName,
        type: classifyOrganizationType(organizationName),
      }).onConflictDoNothing().returning();
      if (organization) {
        organizationId = organization.id;
      } else {
        const [existingOrganization] = await db.select().from(organizations).where(and(
          eq(organizations.workspaceId, workspaceId),
          eq(organizations.name, organizationName)
        )).limit(1);
        organizationId = existingOrganization?.id || null;
      }
    }

    const [newContact] = await db
      .insert(contacts)
      .values({
        id: crypto.randomUUID(),
        workspaceId,
        name: body.name || emailNormalized.split('@')[0],
        emailNormalized,
        organizationId,
        organisation: organizationName,
        country: body.country || null,
        tagsJson: body.tags || [],
        sourceJson: { type: 'manual_entry', created_by: auth.userId },
        status: 'ACTIVE',
        isSuppressed: !!body.isSuppressed,
        suppressionReason: body.isSuppressed ? (body.suppressionReason || 'Manually flagged') : null,
      })
      .returning();

    return NextResponse.json({ contact: newContact }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
