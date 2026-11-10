// @polsia:user-owned
'use client';

import {
  BarChart3,
  ClipboardList,
  FileChartColumn,
  FlaskConical,
  Gift,
  Inbox,
  LayoutDashboard,
  ListFilter,
  MailCheck,
  MailOpen,
  ReceiptText,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

// Add every admin feature here; child pages inherit this navigation.
const navItems = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/analytics', label: 'Event analytics', icon: BarChart3 },
  { href: '/admin/signup-report', label: 'Signup report', icon: ClipboardList },
  { href: '/admin/report-exclusions', label: 'Report exclusions', icon: ListFilter },
  { href: '/admin/contact-messages', label: 'Contact messages', icon: Inbox },
  { href: '/admin/invoice-usage', label: 'Invoice PDF usage', icon: FileChartColumn },
  { href: '/admin/pro-trials', label: 'Pro trial report', icon: BarChart3 },
  { href: '/admin/pro-holiday-purchases', label: 'Prepaid years', icon: ReceiptText },
  { href: '/admin/pro-campaign', label: 'Pro upgrade campaign', icon: MailCheck },
  { href: '/admin/referrals', label: 'Refer & Earn', icon: Gift },
  { href: '/admin/qa-accounts', label: 'QA accounts', icon: FlaskConical },
  { href: '/admin/qa-emails', label: 'QA emails', icon: MailOpen },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-2 pb-1 lg:grid lg:pb-0">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors',
              active
                ? 'bg-secondary text-secondary-foreground'
                : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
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
