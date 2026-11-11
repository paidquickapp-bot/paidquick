// @polsia:user-owned — /invoice-templates/<trade> (plural) is a common spelling of the trade
// template URL. The real pages live at /invoice-template/<trade>; send visitors there instead
// of a 404. Unknown trades go to the template directory.
import { permanentRedirect } from 'next/navigation';
import { invoiceTemplatesRedirectTarget } from '@/lib/business/invoice-template-alias';

type PageProps = { params: Promise<{ slug: string }> };

export default async function InvoiceTemplatesTradeRedirect({ params }: PageProps) {
  const { slug } = await params;
  permanentRedirect(invoiceTemplatesRedirectTarget(slug));
}
