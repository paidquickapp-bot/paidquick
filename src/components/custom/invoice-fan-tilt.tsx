'use client';

// @polsia:user-owned — gives the homepage invoice fan a gentle 3D tilt that follows the pointer.
// Mouse and pen only (not touch), and off when the visitor prefers reduced motion.

import { type ReactNode, useEffect, useRef } from 'react';

const MAX_TILT_DEG = 7;

export function InvoiceFanTilt({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reduceMotion.matches) return;

    let frame = 0;
    const set = (rx: number, ry: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--fan-rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--fan-ry', `${ry.toFixed(2)}deg`);
      });
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = el.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      set(-y * MAX_TILT_DEG, x * MAX_TILT_DEG);
    };
    const onLeave = () => set(0, 0);

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
