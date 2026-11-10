// @polsia:user-owned
import type { Metadata } from 'next';
import { ContactMessagesPanel } from '@/components/custom/admin/contact-messages-panel';

export const metadata: Metadata = {
  title: 'Contact messages | PaidQuick Admin',
  description: 'Messages visitors sent through the website contact form.',
};

export default function ContactMessagesPage() {
  return <ContactMessagesPanel />;
}
