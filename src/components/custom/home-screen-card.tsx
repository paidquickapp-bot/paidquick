// @polsia:user-owned — "Add PaidQuick to your home screen" instructions on /profile (always available,
// even after the pop-up prompt was dismissed). Hidden in the phone apps and once installed.
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { isNativeApp } from '@/lib/business/native-app';
import { isStandaloneMode, supportsIosAddToHomeScreen } from '@/lib/business/pwa';

type Platform = 'ios' | 'android' | 'desktop';

export function HomeScreenCard() {
  const [platform, setPlatform] = useState<Platform | null>(null);

  useEffect(() => {
    const standalone = isStandaloneMode(
      window.matchMedia('(display-mode: standalone)').matches,
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone),
    );
    if (standalone || isNativeApp()) return;
    const ua = window.navigator.userAgent;
    if (supportsIosAddToHomeScreen(ua, window.navigator.maxTouchPoints)) setPlatform('ios');
    else if (/Android/i.test(ua)) setPlatform('android');
    else setPlatform('desktop');
  }, []);

  if (!platform) return null;

  return (
    <Card className="mt-6 border border-border/60 bg-card/95">
      <CardHeader className="pb-2">
        <CardTitle className="text-h4">Add PaidQuick to your home screen</CardTitle>
        <CardDescription>
          Open PaidQuick from an icon like an app: faster invoices, no app store needed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          {platform === 'ios' ? (
            <>
              <li>Open paidquickapp.com in Safari.</li>
              <li>
                Tap the <span className="font-medium text-foreground">Share</span> button.
              </li>
              <li>
                Choose <span className="font-medium text-foreground">Add to Home Screen</span>.
              </li>
            </>
          ) : platform === 'android' ? (
            <>
              <li>Open paidquickapp.com in Chrome.</li>
              <li>
                Tap the <span className="font-medium text-foreground">⋮</span> menu.
              </li>
              <li>
                Choose <span className="font-medium text-foreground">Add to Home screen</span> or{' '}
                <span className="font-medium text-foreground">Install app</span>.
              </li>
            </>
          ) : (
            <>
              <li>On your phone, open paidquickapp.com and sign in.</li>
              <li>
                iPhone: Share, then{' '}
                <span className="font-medium text-foreground">Add to Home Screen</span>. Android: ⋮
                menu, then <span className="font-medium text-foreground">Install app</span>.
              </li>
            </>
          )}
        </ol>
      </CardContent>
    </Card>
  );
}
