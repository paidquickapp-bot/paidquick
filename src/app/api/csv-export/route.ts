// @polsia:user-owned

import 'server-only';
import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';
import { requireProAccess } from '@/lib/business/pro-access';
import { authorizeCsvExport, csvExportSources } from '@/lib/csv-export/sources.server';
import { stripReservedCsvColumns } from '@/lib/csv-export/visible-output.server';
import { type CsvDelimiter, exportResponseSchema } from '@/modules/csv-export/contracts';
import { createCsvExportHandlers } from '@/modules/csv-export/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const handlers = createCsvExportHandlers({
  sources: csvExportSources,
  authorize: authorizeCsvExport,
  allowedOrigin: new URL(CANONICAL_ORIGIN).origin,
});

async function withProAccess(
  request: Request,
  handler: (request: Request) => Promise<Response>,
): Promise<Response> {
  try {
    await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  return handler(request);
}

async function requestDetails(request: Request): Promise<{
  sourceId: string | null;
  delimiter: CsvDelimiter;
}> {
  try {
    const body: unknown = await request.clone().json();
    if (!body || typeof body !== 'object') return { sourceId: null, delimiter: ',' };
    const sourceId = 'sourceId' in body && typeof body.sourceId === 'string' ? body.sourceId : null;
    const delimiter = 'delimiter' in body && body.delimiter === ';' ? ';' : ',';
    return { sourceId, delimiter };
  } catch {
    return { sourceId: null, delimiter: ',' };
  }
}

async function removeInternalMetadata(
  response: Response,
  sourceId: string | null,
  delimiter: CsvDelimiter,
): Promise<Response> {
  if (!response.ok || (sourceId !== 'invoices' && sourceId !== 'payments')) return response;
  let body: unknown;
  try {
    body = await response.clone().json();
  } catch {
    return response;
  }
  const parsed = exportResponseSchema.safeParse(body);
  if (!parsed.success) return response;
  const csv = stripReservedCsvColumns(parsed.data.data.csv, delimiter);
  if (csv === parsed.data.data.csv) return response;
  return Response.json(
    { ...parsed.data, data: { ...parsed.data.data, csv } },
    { status: response.status, headers: response.headers },
  );
}

export function GET(request: Request) {
  return withProAccess(request, handlers.GET);
}

export async function POST(request: Request) {
  const details = await requestDetails(request);
  const response = await withProAccess(request, handlers.POST);
  return removeInternalMetadata(response, details.sourceId, details.delimiter);
}
