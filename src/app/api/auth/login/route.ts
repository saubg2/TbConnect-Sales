import { NextResponse } from 'next/server';
import { signIn, sessionName, sessionSeconds, validOrigin } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

export function GET() {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>TBConnect CRM</title><main><h1>Sign in to TBConnect CRM</h1>
    <form method="post" action="/api/auth/login">
    <p><label>User ID <input name="userId" autocomplete="username" required></label></p>
    <p><label>Access key <input type="password" name="key" autocomplete="current-password" required></label></p>
    <button type="submit">Sign in</button></form></main></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
    },
  });
}

export async function POST(request: Request) {
  if (!validOrigin(request)) return new Response('Invalid origin', { status: 403 });
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    return new Response('Expected form data', { status: 415 });
  }
  const form = new URLSearchParams(await request.text());
  const token = await signIn(form.get('userId') || '', form.get('key') || '').catch(() => null);
  if (!token) return new Response('Sign-in failed. Check your access and try again.', { status: 401 });
  const response = new NextResponse(null, { status: 303, headers: { Location: '/contacts', 'Cache-Control': 'no-store' } });
  response.cookies.set(sessionName, token, {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: sessionSeconds,
  });
  return response;
}
