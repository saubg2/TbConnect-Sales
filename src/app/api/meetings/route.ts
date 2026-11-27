import { NextResponse } from 'next/server';
import { and, desc, eq, gte } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { meetings, contacts, deals } from '@/db/schema';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId') || 'ws_default';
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
      .leftJoin(contacts, eq(contacts.id, meetings.contactId))
      .leftJoin(deals, eq(deals.id, meetings.dealId))
      .where(and(eq(meetings.workspaceId, workspaceId), gte(meetings.meetingDate, fromDate)))
      .orderBy(meetings.meetingDate);

    return NextResponse.json({ meetings: rows });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const workspaceId = body.workspaceId || 'ws_default';

    if (!body.meetingDate) {
      return NextResponse.json({ error: 'Meeting date is required' }, { status: 400 });
    }

    const db = await getDbAsync();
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
