// @polsia:user-owned

import 'server-only';

import { auth } from '@/lib/auth';
import { CsvAccessError, type ExportContext } from '@/modules/csv-export/server';
import { expenseSource } from './expenses.server';
import { invoiceSource } from './invoices.server';
import { paymentSource } from './payments.server';

export const csvExportSources = [invoiceSource, paymentSource, expenseSource];

export async function authorizeCsvExport(
  request: Request,
  _sourceId: string,
): Promise<ExportContext> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) throw new CsvAccessError(401);
  return { actorId: session.user.id, scopeId: session.user.id };
}
