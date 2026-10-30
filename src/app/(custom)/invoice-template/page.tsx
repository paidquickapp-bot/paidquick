import { permanentRedirect } from 'next/navigation';

// /invoice-template has no page of its own; send visitors to the template directory.
export default function InvoiceTemplateIndexRedirect() {
  permanentRedirect('/invoice-templates');
}
