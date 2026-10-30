// @polsia:user-owned — accessible full-size viewer for supplied product captures.
'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import styles from './screenshot-lightbox.module.css';

export function ScreenshotLightbox({
  src,
  alt,
  children,
  className,
}: {
  src: string;
  alt: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={`${styles.trigger} ${className ?? ''}`}
          aria-label={`Open full-size image: ${alt}`}
        >
          {children}
        </button>
      </DialogTrigger>
      <DialogContent className={styles.content}>
        <DialogTitle className={styles.title}>{alt}</DialogTitle>
        <DialogDescription className={styles.description}>
          Full-size product capture. Press Escape to close.
        </DialogDescription>
        <div className={styles.imageFrame}>
          <Image src={src} alt={alt} fill sizes="96vw" unoptimized />
        </div>
      </DialogContent>
    </Dialog>
  );
}
