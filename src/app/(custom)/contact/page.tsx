// @polsia:user-owned
import type { Metadata } from 'next';
import { ContactForm } from '@/components/custom/contact-form';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Contact PaidQuick',
  description: 'Send a question or message to the PaidQuick team.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="max-w-md">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            Contact PaidQuick
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Still have questions?
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Send us a note about your invoice, budget, or PaidQuick Pro. We&apos;ll make sure it
            reaches the right place.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <ContactForm />
        </div>
      </div>
    </main>
  );
}
