// @polsia:user-owned — exact profile document title.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: { absolute: 'Profile · PaidQuick' },
};

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return children;
}
