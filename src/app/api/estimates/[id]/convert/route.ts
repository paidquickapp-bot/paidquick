// @polsia:user-owned — accepted estimate conversion REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { convertEstimate } from '@/lib/business/estimate-delivery';
import { copyEstimateAttachmentsToInvoice } from '@/lib/business/job-attachments';
import { requireProAccess } from '@/lib/business/pro-access';
import { estimateConvertResponseSchema } from '@/lib/contracts/estimate';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  try {
    const result = await convertEstimate({ id, userId: user.id });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
    if (result.kind === 'conflict')
      return NextResponse.json(
        { error: 'Only an accepted estimate can become an invoice.' },
        { status: 409 },
      );
    await copyEstimateAttachmentsToInvoice({
      estimateId: result.estimate.id,
      invoiceId: result.invoice.id,
      userId: user.id,
    });
    return NextResponse.json(
      estimateConvertResponseSchema.parse({
        estimateId: result.estimate.id,
        invoiceId: result.invoice.id,
        invoiceNumber: result.invoice.invoiceNumber,
        hostedUrl: canonicalUrl(hostedInvoicePath(result.invoice.token)),
      }),
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('converted concurrently')) {
      return NextResponse.json(
        { error: 'Conversion is already in progress. Refresh and try again.' },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: 'Unable to convert this estimate right now.' },
      { status: 500 },
    );
  }
}
