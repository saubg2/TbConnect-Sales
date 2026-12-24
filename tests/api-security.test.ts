import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash, randomBytes } from 'node:crypto';
import { createTestDb } from './setup';
import { workspaces, memberships, contacts } from '@/db/schema';
import { GET, POST } from '@/app/api/contacts/route';
import { GET as exportData } from '@/app/api/workspace/export/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as telegram } from '@/app/api/webhooks/telegram/route';
import { NextRequest } from 'next/server';

describe('Sales API access', () => {
  const origin = 'https://crm.example.test';
  const key = randomBytes(32).toString('hex');
  const keyHash = createHash('sha256').update(key).digest('hex');
  let db: any;
  let cookie: string;
  let closeDb: () => Promise<void>;

  beforeEach(async () => {
    const test = await createTestDb();
    db = test.testDb;
    closeDb = () => test.pglite.close();
    await db.insert(workspaces).values([{ id: 'one', name: 'One' }, { id: 'two', name: 'Two' }]);
    await db.insert(memberships).values({ workspaceId: 'one', userId: 'alice', role: 'operator' });
    vi.stubEnv('SALES_ORIGIN', origin);
    vi.stubEnv('SALES_ACCOUNTS_JSON', JSON.stringify([{ userId: 'alice', workspaceId: 'one', keyHash }]));
    vi.stubEnv('SALES_SESSION_SECRET', randomBytes(32).toString('hex'));
    const response = await login(new Request(origin + '/api/auth/login', {
      method: 'POST', headers: { origin }, body: new URLSearchParams({ userId: 'alice', key }),
    }));
    expect(response.status).toBe(303);
    cookie = response.headers.get('set-cookie')!.split(';')[0];
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await closeDb();
  });

  it('denies missing and modified sessions', async () => {
    expect((await GET(new Request(origin))).status).toBe(401);
    expect((await GET(new Request(origin, { headers: { cookie: cookie + 'x' } }))).status).toBe(401);
  });

  it('uses session identity for writes and ignores foreign workspace selectors', async () => {
    const body = JSON.stringify({ workspaceId: 'two', userId: 'someone', email: 'test@example.test' });
    const request = () => new Request(origin, { method: 'POST', headers: { cookie, origin }, body });
    expect((await POST(request())).status).toBe(201);
    const [contact] = await db.select().from(contacts);
    expect(contact.workspaceId).toBe('one');
    expect(contact.sourceJson.created_by).toBe('alice');
    const response = await GET(new Request(origin + '/api/contacts?workspaceId=two', { headers: { cookie } }));
    expect(JSON.stringify(await response.json())).toContain('test@example.test');
  });

  it('checks current membership and role on each request', async () => {
    const request = () => new NextRequest(origin, { headers: { cookie } });
    expect((await exportData(request())).status).toBe(403);
    await db.update(memberships).set({ role: 'viewer' });
    expect((await POST(new Request(origin, { method: 'POST', headers: { cookie, origin } }))).status).toBe(403);
    await db.delete(memberships);
    expect((await GET(request())).status).toBe(403);
  });

  it('rejects cross-origin writes', async () => {
    expect((await POST(new Request(origin, {
      method: 'POST', headers: { cookie, origin: 'https://other.example.test' },
    }))).status).toBe(403);
  });

  it('requires Telegram authentication and claims each delivery once', async () => {
    vi.stubEnv('TELEGRAM_WEBHOOK_WORKSPACE_ID', 'one');
    const secret = randomBytes(32).toString('hex');
    const request = () => new Request(origin, {
      method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret },
      body: JSON.stringify({ update_id: 5 }),
    });
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', '');
    expect((await telegram(request())).status).toBe(503);
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', secret);
    const results = await Promise.all([telegram(request()), telegram(request())]);
    const payloads = await Promise.all(results.map(r => r.json()));
    expect(payloads.filter(p => p.duplicate)).toHaveLength(1);
  });
});
