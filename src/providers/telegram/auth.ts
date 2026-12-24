import { eq, and, sql } from 'drizzle-orm';
import { memberships, events } from '@/db/schema';

export class TelegramAuthService {
  constructor(private db: any, private workspaceId?: string) {}

  async generateLinkingTokenAsync(workspaceId: string, userId: string): Promise<string> {
    const code = 'link_' + crypto.randomUUID().replace(/-/g, '');
    const expiresAt = Date.now() + 15 * 60 * 1000;
    const [member] = await this.db.select().from(memberships)
      .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId))).limit(1);
    if (!member || !['owner', 'operator'].includes(member.role)) throw new Error('Access denied');
    await this.db.update(memberships).set({
      permissionsJson: { ...member.permissionsJson, pendingLinkToken: { code, expiresAt } },
    }).where(eq(memberships.id, member.id));
    return code;
  }

  async linkTelegramUser(code: string, telegramChatId: string, telegramUserId: string, telegramUsername?: string) {
    const match = sql`${memberships.permissionsJson}->'pendingLinkToken'->>'code' = ${code}`;
    const [target] = await this.db.select().from(memberships).where(and(
      match, this.workspaceId ? eq(memberships.workspaceId, this.workspaceId) : undefined,
    )).limit(1);
    if (!target || !['owner', 'operator'].includes(target.role) ||
        !(target.permissionsJson.pendingLinkToken.expiresAt > Date.now())) {
      throw new Error('Invalid or expired linking token');
    }
    const { pendingLinkToken, ...cleanPerms } = target.permissionsJson;
    const updatedPerms = {
      ...cleanPerms,
      telegram: {
        chatId: telegramChatId,
        userId: telegramUserId,
        username: telegramUsername || null,
        linkedAt: new Date().toISOString(),
      },
    };
    const [linked] = await this.db.update(memberships).set({ permissionsJson: updatedPerms })
      .where(and(eq(memberships.id, target.id), match, eq(memberships.role, target.role)))
      .returning({ id: memberships.id });
    if (!linked) throw new Error('Invalid or expired linking token');
    await this.db.insert(events).values({
      workspaceId: target.workspaceId,
      eventType: 'TELEGRAM_ACCOUNT_LINKED',
      payloadJson: { userId: target.userId, telegramChatId, telegramUserId, telegramUsername },
    });
    return { workspaceId: target.workspaceId, userId: target.userId, telegramChatId };
  }

  async getMemberByTelegramUser(telegramUserId: string) {
    const allMemberships = await this.db.select().from(memberships)
      .where(this.workspaceId ? eq(memberships.workspaceId, this.workspaceId) : undefined);

    for (const m of allMemberships) {
      const rawPerms = m.permissionsJson ?? m.permissions_json ?? {};
      const perms = typeof rawPerms === 'string' ? JSON.parse(rawPerms) : rawPerms;
      if (perms.telegram && String(perms.telegram.userId) === String(telegramUserId)) {
        return {
          workspaceId: m.workspaceId || m.workspace_id,
          userId: m.userId || m.user_id,
          role: m.role,
          chatId: perms.telegram.chatId,
        };
      }
    }

    return null;
  }
}
