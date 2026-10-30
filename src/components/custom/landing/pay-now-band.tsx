// @polsia:user-owned — the app-specific Pay Now product showcase.
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { LandingConfig, PayNowSection } from '@/lib/business/landing/types';
import { DemoVideoGrid } from './demo-video-grid';
import styles from './pay-now-band.module.css';

export function PayNowBand({
  section,
  walkthroughVideo,
  walkthroughOpen,
  onOpenWalkthrough,
  onCloseWalkthrough,
}: {
  section: PayNowSection;
  walkthroughVideo: LandingConfig['walkthroughVideo'];
  walkthroughOpen: boolean;
  onOpenWalkthrough: () => void;
  onCloseWalkthrough: () => void;
}) {
  return (
    <div className={styles.band}>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>Hosted invoice</p>
        <h2>{section.heading}</h2>
        <p className={styles.description}>{section.description}</p>
        <p className={styles.disclaimer}>{section.disclaimer}</p>
        <Button asChild className={styles.sampleAction}>
          <Link href={section.action.href}>
            {section.action.label}
            <span aria-hidden="true">↗</span>
          </Link>
        </Button>
      </div>
      <div className={styles.demoArea}>
        <DemoVideoGrid
          videos={section.videos ?? []}
          walkthroughVideo={walkthroughVideo}
          walkthroughOpen={walkthroughOpen}
          onOpenWalkthrough={onOpenWalkthrough}
          onCloseWalkthrough={onCloseWalkthrough}
        />
      </div>
    </div>
  );
}
