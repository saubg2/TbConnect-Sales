import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { HostingerImapListener } from '@/providers/email/imap-listener';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await authorize(req, 'owner');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    const listener = new HostingerImapListener(undefined, db);

    if (!listener.isConfigured()) {
      return NextResponse.json({
        ok: false,
        error: 'Hostinger IMAP credentials not configured. Please set IMAP_PASSWORD in Railway variables.',
      }, { status: 400 });
    }

    const result = await listener.syncInbox(workspaceId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
