import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDbAsync } from '@/db/client';
import { TenantAuthService, type UserRole } from './tenant';

const accountSchema = z.object({
  userId: z.string().min(1).max(200),
  workspaceId: z.string().min(1).max(200),
  keyHash: z.string().regex(/^[a-f0-9]{64}$/),
});
type Account = z.infer<typeof accountSchema>;
export const sessionName = '__Host-sales_session';
export const sessionSeconds = 8 * 60 * 60;

function accounts(): Account[] {
  const list = z.array(accountSchema).parse(JSON.parse(process.env.SALES_ACCOUNTS_JSON || '[]'));
  if (new Set(list.map(a => a.userId)).size !== list.length ||
      new Set(list.map(a => a.keyHash)).size !== list.length) {
    throw new Error('Duplicate Sales account or key');
  }
  return list;
}

function sign(account: Account, payload: string) {
  const secret = process.env.SALES_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('Missing Sales session secret');
  return createHmac('sha256', secret)
    .update(JSON.stringify([account.userId, account.workspaceId, account.keyHash, payload]))
    .digest('hex');
}

export function validOrigin(request: Request) {
  const origin = process.env.SALES_ORIGIN;
  return !!origin && origin.startsWith('https://') && request.headers.get('origin') === origin;
}

export async function signIn(userId: string, key: string) {
  if (!/^[a-f0-9]{64}$/.test(key)) return null;
  const account = accounts().find(a => a.userId === userId);
  const digest = createHash('sha256').update(key).digest();
  if (!account || !timingSafeEqual(digest, Buffer.from(account.keyHash, 'hex'))) return null;
  const auth = new TenantAuthService(await getDbAsync());
  await auth.assertPermission(account.workspaceId, account.userId);
  const payload = Buffer.from(JSON.stringify([userId, Date.now() + sessionSeconds * 1000])).toString('base64url');
  return payload + '.' + sign(account, payload);
}

export function readSession(token?: string) {
  if (!token || token.length > 2048) return null;
  const [payload, signature, extra] = token.split('.');
  if (extra !== undefined || !/^[a-f0-9]{64}$/.test(signature)) return null;
  let values: unknown;
  try {
    values = JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }
  if (!Array.isArray(values) || typeof values[0] !== 'string' ||
      !Number.isSafeInteger(values[1]) || values[1] <= Date.now()) return null;
  const account = accounts().find(a => a.userId === values[0]);
  if (!account || !timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(sign(account, payload), 'hex'))) {
    return null;
  }
  return { workspaceId: account.workspaceId, userId: account.userId };
}

export async function authorize(request: Request, minimum: UserRole) {
  const cookie = request.headers.get('cookie')?.split(';').map(c => c.trim())
    .find(c => c.startsWith(sessionName + '='));
  const session = readSession(cookie?.slice(sessionName.length + 1));
  if (!session) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (request.method !== 'GET' && !validOrigin(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const auth = new TenantAuthService(await getDbAsync());
  try {
    return await auth.assertPermission(session.workspaceId, session.userId, minimum);
  } catch {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }
}
