import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { TelegramAuthService } from '@/providers/telegram/auth';
import { memberships } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  if (workspaceId !== process.env.TELEGRAM_WEBHOOK_WORKSPACE_ID || !process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Telegram unavailable for this workspace' }, { status: 503 });
  }
  try {
    const db = await getDbAsync();
    const members = await db
      .select()
      .from(memberships)
      .where(eq(memberships.workspaceId, workspaceId));

    const linkedOperators = members.map((m: any) => {
      const perms = (m.permissionsJson as Record<string, any>) || {};
      return {
        userId: m.userId,
        role: m.role,
        telegramLinked: !!perms.telegram,
        telegramUsername: perms.telegram?.username,
        telegramChatId: perms.telegram?.chatId,
        linkedAt: perms.telegram?.linkedAt,
      };
    });

    return NextResponse.json({ members: linkedOperators });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  if (workspaceId !== process.env.TELEGRAM_WEBHOOK_WORKSPACE_ID || !process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Telegram unavailable for this workspace' }, { status: 503 });
  }
  try {
    const db = await getDbAsync();

    const authService = new TelegramAuthService(db);
    const code = await authService.generateLinkingTokenAsync(workspaceId, auth.userId);
    
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const appUrl = process.env.SALES_ORIGIN;
    let botHandle = process.env.TELEGRAM_BOT_HANDLE || 'RelationshipAgentBot';

    if (botToken) {
      try {
        // 1. Auto-fetch bot's exact username from Telegram
        const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
        const meData = await meRes.json();
        if (meData.ok && meData.result?.username) {
          botHandle = meData.result.username;
        }

        // 2. Register the verification secret alongside the webhook URL
        const webhookUrl = `${appUrl}/api/webhooks/telegram`;
        const registered = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: webhookUrl, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET }),
        });
        if (!registered.ok || !(await registered.json()).ok) throw new Error('Registration failed');
      } catch {
        return NextResponse.json({ error: 'Telegram registration failed' }, { status: 502 });
      }
    }

    const linkUrl = `https://t.me/${botHandle}?start=${code}`;

    return NextResponse.json({
      success: true,
      code,
      linkUrl,
      botHandle,
      expiresInMinutes: 15,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
