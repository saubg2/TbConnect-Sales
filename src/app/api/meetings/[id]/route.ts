import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDbAsync } from '@/db/client';
import { meetings } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await authorize(req, 'owner');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    await db
      .delete(meetings)
      .where(and(eq(meetings.id, params.id), eq(meetings.workspaceId, workspaceId)));

    return NextResponse.json({ success: true });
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

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (body.meetingDate !== undefined) updateData.meetingDate = String(body.meetingDate).slice(0, 10);
    if (body.meetingTime !== undefined) updateData.meetingTime = body.meetingTime;
    if (body.zoomLink !== undefined) updateData.zoomLink = body.zoomLink;
    if (body.agenda !== undefined) updateData.agenda = body.agenda;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.title !== undefined) updateData.title = body.title;

    const db = await getDbAsync();
    const [updated] = await db
      .update(meetings)
      .set(updateData)
      .where(and(eq(meetings.id, params.id), eq(meetings.workspaceId, workspaceId)))
      .returning();

    return NextResponse.json({ success: true, meeting: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
