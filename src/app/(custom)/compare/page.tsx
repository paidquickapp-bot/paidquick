// @polsia:user-owned — module root route redirects to the named comparison page.

import { redirect } from 'next/navigation';

export default function ComparePage(): never {
  redirect('/compare/invoice-fly');
}
