// @polsia:user-owned

import type { HTMLAttributes, ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import styles from './dashboard-card.module.css';

export interface DashboardCardProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function DashboardCard({
  title,
  description,
  action,
  children,
  className,
  ...props
}: DashboardCardProps) {
  return (
    <Card className={cn(styles.card, className)} {...props}>
      <CardHeader className="flex min-w-0 flex-col items-start justify-between gap-3 space-y-0 pb-3 sm:flex-row sm:gap-4">
        <div className="grid min-w-0 gap-1">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description ? (
            <CardDescription className="break-words text-sm">{description}</CardDescription>
          ) : null}
        </div>
        {action ? <div className="max-w-full shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
