// @polsia:user-owned
'use client';

import {
  CalendarClock,
  FileCheck2,
  Gift,
  LayoutDashboard,
  PiggyBank,
  Settings2,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import styles from './dashboard-nav.module.css';

const navItems = [
  {
    href: '/dashboard',
    label: 'Overview',
    icon: LayoutDashboard,
  },
  {
    href: '/dashboard/payments',
    label: 'Payments',
    icon: WalletCards,
  },
  {
    href: '/dashboard/income',
    label: 'Income & tax',
    icon: PiggyBank,
  },
  {
    href: '/dashboard/retainers',
    label: 'Retainers',
    icon: CalendarClock,
  },
  {
    href: '/dashboard/estimates',
    label: 'Estimates',
    icon: FileCheck2,
  },
  {
    href: '/dashboard/refer',
    label: 'Refer & Earn',
    icon: Gift,
  },
  {
    href: '/dashboard#settings',
    label: 'Settings',
    icon: Settings2,
  },
];

export function DashboardNav() {
  const pathname = usePathname();
  const [hash, setHash] = useState('');

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  return (
    <nav
      aria-label="Dashboard"
      className={cn(styles.nav, '-mx-1 px-1 pb-2 lg:mx-0 lg:px-0 lg:pb-0')}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/dashboard'
            ? pathname === item.href && hash !== '#settings'
            : item.href === '/dashboard#settings'
              ? pathname === '/dashboard' && hash === '#settings'
              : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2.5 text-xs font-semibold transition-colors outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring sm:px-3 sm:text-sm lg:rounded-lg',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-accent/70 hover:text-accent-foreground',
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
