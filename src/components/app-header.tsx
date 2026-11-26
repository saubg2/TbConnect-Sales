'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const links = [
  { href: '/contacts', label: 'CRM' },
  { href: '/actions', label: 'Actions' },
  { href: '/agents', label: 'Agents' },
  { href: '/settings', label: 'Settings' },
];

export function AppHeader({ actions }: { actions?: ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-5 shadow-sm">
      <div className="flex h-full items-center">
        <Link href="/contacts" className="mr-8 text-sm font-black tracking-[-0.02em] text-slate-900 hover:text-indigo-600 transition">
          TBCONNECT
        </Link>
        <nav className="flex h-full items-center gap-1">
          {links.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex h-9 items-center rounded-md px-3 text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
