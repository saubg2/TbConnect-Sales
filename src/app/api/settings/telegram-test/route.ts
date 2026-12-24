import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { TelegramBotService } from '@/providers/telegram/bot';
import { memberships } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    const members = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, auth.userId)));

    const linked = members.find((m: any) => {
      const rawPerms = m.permissionsJson ?? m.permissions_json ?? {};
      const perms = typeof rawPerms === 'string' ? JSON.parse(rawPerms) : rawPerms;
      return !!perms.telegram?.chatId;
    });

    if (!linked) {
      return NextResponse.json({ error: 'No Telegram account linked yet' }, { status: 400 });
    }

    const rawPerms = linked.permissionsJson ?? linked.permissions_json ?? {};
    const perms = typeof rawPerms === 'string' ? JSON.parse(rawPerms) : rawPerms;
    const chatId = perms.telegram.chatId;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const botService = new TelegramBotService({ botToken }, db);

    const res = await botService.sendInboundAlert(chatId, {
      fromName: 'TBConnect Alert Bot',
      fromEmail: 'contact@tbconnect.in',
      subject: '✅ Telegram Integration Active',
      message: 'Connection confirmed! You will receive real-time approval requests and incoming reply notifications here.',
    });

    return NextResponse.json({ success: true, result: res });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
