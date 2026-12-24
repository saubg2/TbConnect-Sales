import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { readSession, sessionName } from '@/core/auth/session';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!readSession(cookies().get(sessionName)?.value)) redirect('/api/auth/login');
  return children;
}
