// @polsia:user-owned
import type { Metadata } from 'next';
import { ContactForm } from '@/components/custom/contact-form';
import { ProtectedEmailLink } from '@/components/custom/protected-email-link';
import { seoMetadata } from '@/lib/seo';
import { supportEmail } from '@/lib/support-contact';

export const metadata: Metadata = seoMetadata({
  title: 'Contact PaidQuick',
  description: `Questions about invoices, PaidQuick Pro or your account? Email ${supportEmail} or send a message here.`,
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
          <div className="mt-8 rounded-2xl border border-border bg-card p-5">
            <p className="text-sm font-semibold text-foreground">Prefer email?</p>
            <ProtectedEmailLink
              email={supportEmail}
              className="mt-1 inline-flex break-words text-lg font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:text-primary/80"
            />
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Include your invoice number or the email on your account if your question is about a
              specific invoice.
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <ContactForm />
        </div>
      </div>
    </main>
  );
}
