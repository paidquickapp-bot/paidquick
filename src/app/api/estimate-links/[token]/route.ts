// @polsia:user-owned — public estimate review REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import {
  formatCustomerDocumentDate,
  localizeDocumentSpec,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import { markEstimateViewed, projectEstimate } from '@/lib/business/estimate-delivery';
import { getEstimateDepositPayment } from '@/lib/business/estimate-deposits';
import {
  applyInvoiceAttribution,
  TRIAL_PAIDQUICK_ATTRIBUTION,
} from '@/lib/business/invoice-attribution';
import { listJobAttachments } from '@/lib/business/job-attachments';
import { getTrialAccountState } from '@/lib/business/pro-trial-usage';
import { estimatePublicResponseSchema } from '@/lib/contracts/estimate';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let estimate: Awaited<ReturnType<typeof prisma.estimate.findUnique>>;
  try {
    const viewed = await withTransientDatabaseRetry(() => markEstimateViewed(token));
    estimate =
      viewed ??
      (await withTransientDatabaseRetry(() => prisma.estimate.findUnique({ where: { token } })));
  } catch (error) {
    logApiFailure('estimate-links.get', error);
    return NextResponse.json(
      { error: 'This estimate is temporarily unavailable.' },
      { status: 503 },
    );
  }
  if (!estimate || !estimate.sentAt) {
    return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
  }
  try {
    const [item, depositPayment, trialState, attachments] = await Promise.all([
      Promise.resolve(projectEstimate(estimate)),
      withTransientDatabaseRetry(() => getEstimateDepositPayment(estimate)),
      getTrialAccountState(estimate.userId),
      listJobAttachments({ type: 'estimate', id: estimate.id }),
    ]);
    const trialAttribution = Boolean(
      trialState.trial &&
        !trialState.converted &&
        estimate.sentAt &&
        estimate.sentAt >= trialState.trial.startedAt,
    );
    const converted = estimate.convertedHostedInvoiceId
      ? await withTransientDatabaseRetry(() => {
          const convertedHostedInvoiceId = estimate.convertedHostedInvoiceId;
          if (!convertedHostedInvoiceId) return Promise.resolve(null);
          return prisma.hostedInvoice.findUnique({
            where: { id: convertedHostedInvoiceId },
            select: { token: true, sentAt: true },
          });
        })
      : null;
    return NextResponse.json(
      estimatePublicResponseSchema.parse({
        id: item.id,
        language: item.language,
        reviewUrl: canonicalUrl(`/estimate/${estimate.token}`),
        senderName: item.senderName,
        clientName: estimate.clientName,
        estimateNumber: estimate.estimateNumber,
        issueDate: formatCustomerDocumentDate(
          item.documentSpec.meta?.find((row) => row.label === 'Issue date')?.value ?? 'Not set',
          item.language,
        ),
        dueDate: formatCustomerDocumentDate(
          item.documentSpec.meta?.find((row) => row.label === 'Due date')?.value ?? 'Not set',
          item.language,
        ),
        totalCents: item.totalCents,
        depositCents: estimate.depositCents,
        status: item.status,
        sentAt: estimate.sentAt.toISOString(),
        firstViewedAt: estimate.firstViewedAt?.toISOString() ?? null,
        acceptedAt: estimate.acceptedAt?.toISOString() ?? null,
        rejectedAt: estimate.rejectedAt?.toISOString() ?? null,
        decisionAt: estimate.decisionAt?.toISOString() ?? null,
        convertedAt: estimate.convertedAt?.toISOString() ?? null,
        convertedHostedInvoiceId: estimate.convertedHostedInvoiceId,
        convertedHostedUrl: converted?.sentAt
          ? canonicalUrl(hostedInvoicePath(converted.token))
          : null,
        depositPayment: {
          ...depositPayment,
          methods: depositPayment.methods.map((method) => ({
            ...method,
            label: localizedPaymentMethodLabel(method.label, item.language),
            prefillNote: localizedPaymentInstructionText(method.prefillNote, item.language),
          })),
        },
        documentSpec: documentSpecSchema.parse(
          localizeDocumentSpec(
            trialAttribution
              ? applyInvoiceAttribution(item.documentSpec, false, TRIAL_PAIDQUICK_ATTRIBUTION)
              : item.documentSpec,
            item.language,
            'estimate',
          ),
        ),
        trialAttribution,
        attachments,
      }),
    );
  } catch (error) {
    logApiFailure('estimate-links.project', error);
    return NextResponse.json({ error: 'This estimate is no longer available.' }, { status: 404 });
  }
}
