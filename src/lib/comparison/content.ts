// @polsia:user-owned — sourced PaidQuick and Invoice Fly comparison content.

import { HOLIDAY_ANNUAL_COPY } from '@/lib/business/pro';
import type { ComparisonContent } from '@/modules/comparison-page/types';

export function getComparisonContent(holidayDealAvailable: boolean): ComparisonContent {
  return {
    eyebrow: 'PaidQuick vs. Invoice Fly',
    title: 'Compare invoice pricing and workflow features',
    intro:
      'A sourced look at published prices, invoice access, automatic reminders, Spanish documents, estimate deposits, payment handling, and expenses.',
    tableCaption: 'PaidQuick and Invoice Fly pricing and product features',
    columns: [
      {
        id: 'paidquick',
        name: 'PaidQuick',
        description: 'Invoices, estimates, and client payment options.',
        featured: true,
      },
      {
        id: 'invoice-fly',
        name: 'Invoice Fly',
        description: 'Invoice tools with iOS and Android apps.',
      },
    ],
    groups: [
      {
        label: 'Pricing and getting started',
        rows: [
          {
            label: 'Published subscription prices',
            values: {
              paidquick: holidayDealAvailable
                ? `Holiday Deal options are separate: a $5/month subscription while active, or the one-time annual purchase: ${HOLIDAY_ANNUAL_COPY} Regular subscription prices are $9/month or $90/year.`
                : 'Regular $9/month or $90/year.',
              'invoice-fly': '$8.99/week or $98.99/year (their website).',
            },
          },
          {
            label: 'Start an invoice without signing up',
            values: {
              paidquick:
                'Create and preview a free invoice without an account. Email verification is needed to email the PDF.',
              'invoice-fly': 'The app listings show a free download with in-app purchases.',
            },
          },
        ],
      },
      {
        label: 'Invoice workflow',
        rows: [
          {
            label: 'Automatic payment reminders',
            values: {
              paidquick:
                'Pro can send automatic invoice reminders before, on, and after due dates.',
              'invoice-fly': 'Invoice Fly advertises automatic invoice reminders.',
            },
          },
          {
            label: 'Spanish invoices and estimates',
            values: {
              paidquick:
                'Standard document labels and copy can be rendered in Spanish; custom descriptions stay as entered.',
              'invoice-fly': 'Not confirmed in the cited public product materials.',
            },
          },
          {
            label: 'Deposits on estimates',
            values: {
              paidquick: 'Pro supports client-approved estimates with optional deposits.',
              'invoice-fly':
                'Invoice Fly supports estimate deposit requests when Stripe or PayPal is enabled.',
            },
          },
          {
            label: 'Where invoice payments go',
            values: {
              paidquick:
                'Clients pay you directly through the payment options you add, like Venmo, Cash App, PayPal or Zelle. PaidQuick never processes or holds the money and takes no cut.',
              'invoice-fly':
                'Invoice Fly’s website describes online payment collection from invoices.',
            },
          },
          {
            label: 'Expense and receipt tools',
            values: {
              paidquick: 'Pro includes expense tracking and receipt photos.',
              'invoice-fly': 'Expense tracking and receipt scanning.',
            },
          },
          {
            label: 'Mobile apps',
            values: {
              paidquick: 'PaidQuick is available as a web app.',
              'invoice-fly': 'Invoice Fly has iOS and Android apps.',
            },
          },
        ],
      },
    ],
    lastReviewed: 'Oct 28, 2026',
    disclaimer:
      'Prices and feature notes checked Oct 28, 2026. Public prices and features can change; review the linked product pages and app listings for current terms. PaidQuick Holiday Deal terms are subject to the stated cutoff.',
    cta: {
      title: 'Try PaidQuick Pro free for 7 days',
      description: holidayDealAvailable
        ? 'After the trial, choose a separate $5/month Holiday subscription or the $39 one-time annual purchase.'
        : 'Then $9/month or $90/year after the free trial',
      label: 'Start my 7-day free trial, no card needed',
      href: '/signup?plan=monthly',
    },
  };
}
