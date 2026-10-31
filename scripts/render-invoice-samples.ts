// @polsia:user-owned — renders sample invoice PDFs/PNGs for every PaidQuick template.
//
// Usage (from the repository root):
//   npx tsx --conditions=react-server scripts/render-invoice-samples.ts [outDir]
//
// Writes one PDF per template (plus a Spanish Bold sample and a long multi-page
// sample) and converts page 1 of each to PNG with `pdftoppm -png -r 110` when
// poppler is installed. Only pure modules are imported (no Prisma, no env).

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { localizeDocumentSpec } from '../src/lib/business/document-language';
import { buildEstimateDocument } from '../src/lib/business/estimate';
import {
  buildInvoiceDocument,
  type InvoiceDraft,
  type InvoiceTemplate,
} from '../src/lib/business/invoice';
import { applyInvoiceAttribution } from '../src/lib/business/invoice-attribution';
import { restrictFreeInvoiceLayout } from '../src/lib/pdf/invoice-layout';
import { renderInvoicePdf } from '../src/lib/pdf/invoice-renderer';

const outDir = resolve(process.argv[2] ?? '/home/claude/invoice-samples');
mkdirSync(outDir, { recursive: true });

const logoDataUrl = `data:image/png;base64,${readFileSync(resolve(process.cwd(), 'scripts/fixtures/sample-lawn-logo.png')).toString('base64')}`;

const draft: InvoiceDraft = {
  businessName: 'Green Lawn Care LLC',
  businessContact: 'hello@greenlawncare.com | (904) 555-0142',
  businessAddress: '2150 Riverside Ave, Suite 4\nJacksonville, FL 32204',
  clientName: 'Maria Lopez',
  clientContact: 'maria.lopez@example.com | (904) 555-0187',
  clientAddress: '418 Oak Hollow Dr\nJacksonville, FL 32258',
  invoiceNumber: 'INV-1042',
  issueDate: '2026-10-30',
  dueDate: '2026-11-14',
  taxRate: '7',
  notes: [
    'Thanks for choosing Green Lawn Care! Next service visit is scheduled for Thursday, Nov 6.',
    '',
    'Payment method: Venmo',
    'Send payment directly to: @GreenLawnJax',
    'Include invoice INV-1042 in the payment note.',
    '',
    'Payment method: Zelle',
    'Send payment directly to: pay@greenlawncare.com',
    'Include invoice INV-1042 in the payment note.',
  ].join('\n'),
  lineItems: [
    {
      id: 'l1',
      description: 'Weekly mowing, edging & blowing (October, 4 visits)',
      quantity: '4',
      rate: '45.00',
    },
    {
      id: 'l2',
      description: 'Hedge trimming — front and side yard',
      quantity: '1',
      rate: '120.00',
    },
    {
      id: 'l3',
      description: 'Brown hardwood mulch, installed (per cubic yard)',
      quantity: '3',
      rate: '68.00',
    },
    { id: 'l4', description: 'Fall leaf cleanup and haul-away', quantity: '1', rate: '95.00' },
  ],
};

const proBranding = { invoiceAccentColor: null, logoDataUrl, hidePaidQuickFooter: true };
const options = { currency: 'USD' as const, discount: '', logoDataUrl };

type Sample = { name: string; spec: Parameters<typeof renderInvoicePdf>[0] };

function invoiceSample(template: InvoiceTemplate, opts: { logo?: boolean; free?: boolean } = {}) {
  const built = buildInvoiceDocument(
    draft,
    template,
    opts.free ? null : { ...proBranding, logoDataUrl: opts.logo === false ? null : logoDataUrl },
    opts.logo === false || opts.free ? { ...options, logoDataUrl: null } : options,
    { paymentTermsDays: 15 },
  );
  // Free documents go through the same restriction + attribution as the download routes.
  return opts.free
    ? applyInvoiceAttribution(restrictFreeInvoiceLayout(built.documentSpec), false)
    : built.documentSpec;
}

const longDraft: InvoiceDraft = {
  ...draft,
  invoiceNumber: 'INV-1043',
  notes: `${draft.notes.split('\n')[0]}\n\nAll green waste is composted locally. Please keep gates unlocked on service days and secure pets indoors. Irrigation adjustments are included with every visit; repairs are quoted separately.\n\nPayment method: Venmo\nSend payment directly to: @GreenLawnJax\nInclude invoice INV-1043 in the payment note.`,
  lineItems: Array.from({ length: 30 }, (_, index) => ({
    id: `long-${index}`,
    description:
      index % 7 === 3
        ? `Week ${index + 1}: mowing, edging, string trimming around beds and fence line, blowing walkways and driveway, plus a quick check of irrigation heads`
        : `Week ${index + 1}: weekly mowing, edging & blowing`,
    quantity: '1',
    rate: index % 7 === 3 ? '65.00' : '45.00',
  })),
};

const samples: Sample[] = [
  { name: 'invoice-classic', spec: invoiceSample('classic', { free: true }) },
  { name: 'invoice-classic-pro', spec: invoiceSample('classic') },
  { name: 'invoice-modern', spec: invoiceSample('modern') },
  { name: 'invoice-minimal', spec: invoiceSample('minimal', { logo: false }) },
  { name: 'invoice-bold', spec: invoiceSample('bold') },
  { name: 'invoice-contractor', spec: invoiceSample('contractor') },
  {
    name: 'invoice-bold-es',
    spec: localizeDocumentSpec(invoiceSample('bold'), 'es', 'invoice'),
  },
  {
    name: 'invoice-modern-purple-accent',
    spec: buildInvoiceDocument(
      draft,
      'modern',
      proBranding,
      { ...options, accentColor: '#5B3E96' },
      {
        paymentTermsDays: 15,
      },
    ).documentSpec,
  },
  {
    name: 'invoice-long-classic',
    spec: buildInvoiceDocument(
      longDraft,
      'classic',
      proBranding,
      { ...options, discount: '50.00' },
      {
        paymentTermsDays: 15,
      },
    ).documentSpec,
  },
  {
    name: 'invoice-long-contractor',
    spec: buildInvoiceDocument(longDraft, 'contractor', proBranding, options, {
      paymentTermsDays: 15,
    }).documentSpec,
  },
  {
    name: 'estimate-modern',
    spec: buildEstimateDocument({ ...draft, invoiceNumber: 'EST-2001' }, 'modern', {
      depositCents: 15000,
    }).documentSpec,
  },
];

async function main() {
  for (const sample of samples) {
    const bytes = await renderInvoicePdf(sample.spec);
    const pdfPath = join(outDir, `${sample.name}.pdf`);
    writeFileSync(pdfPath, bytes);
    try {
      execFileSync('pdftoppm', [
        '-png',
        '-r',
        '110',
        '-f',
        '1',
        '-l',
        '1',
        '-singlefile',
        pdfPath,
        join(outDir, sample.name),
      ]);
      if (sample.name.startsWith('invoice-long')) {
        execFileSync('pdftoppm', [
          '-png',
          '-r',
          '110',
          '-f',
          '2',
          '-l',
          '2',
          '-singlefile',
          pdfPath,
          join(outDir, `${sample.name}-page2`),
        ]);
      }
    } catch {
      process.stderr.write(`pdftoppm unavailable; skipped PNG for ${sample.name}\n`);
    }
    process.stdout.write(`wrote ${pdfPath}\n`);
  }
}

main().catch((error) => {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exit(1);
});
