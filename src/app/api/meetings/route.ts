import { validReferences } from '@/core/auth/references';
import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { and, desc, eq, gte } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { meetings, contacts, deals } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const { searchParams } = new URL(req.url);
    const fromDate = searchParams.get('fromDate') || '2026-11-27';

    const db = await getDbAsync();
    const rows = await db
      .select({
        id: meetings.id,
        workspaceId: meetings.workspaceId,
        contactId: meetings.contactId,
        dealId: meetings.dealId,
        title: meetings.title,
        meetingDate: meetings.meetingDate,
        meetingTime: meetings.meetingTime,
        zoomLink: meetings.zoomLink,
        agenda: meetings.agenda,
        status: meetings.status,
        createdAt: meetings.createdAt,
        contactName: contacts.name,
        contactEmail: contacts.emailNormalized,
        contactOrganisation: contacts.organisation,
        contactCountry: contacts.country,
        dealName: deals.name,
        dealStage: deals.stage,
      })
      .from(meetings)
      .leftJoin(contacts, and(eq(contacts.id, meetings.contactId), eq(contacts.workspaceId, meetings.workspaceId)))
      .leftJoin(deals, and(eq(deals.id, meetings.dealId), eq(deals.workspaceId, meetings.workspaceId)))
      .where(and(eq(meetings.workspaceId, workspaceId), gte(meetings.meetingDate, fromDate)))
      .orderBy(meetings.meetingDate);

    return NextResponse.json({ meetings: rows });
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

    if (!body.meetingDate) {
      return NextResponse.json({ error: 'Meeting date is required' }, { status: 400 });
    }

    const db = await getDbAsync();
    if (!await validReferences(db, workspaceId, body)) {
      return NextResponse.json({ error: 'Invalid workspace reference' }, { status: 400 });
    }
    const newMeeting = {
      id: crypto.randomUUID(),
      workspaceId,
      contactId: body.contactId || null,
      dealId: body.dealId || null,
      title: body.title || 'Scheduled Meeting',
      meetingDate: String(body.meetingDate).slice(0, 10),
      meetingTime: body.meetingTime || '09:30 PM IST',
      zoomLink: body.zoomLink || null,
      agenda: body.agenda || null,
      status: body.status || 'SCHEDULED',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const [inserted] = await db.insert(meetings).values(newMeeting).returning();
    return NextResponse.json({ success: true, meeting: inserted });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
