// @polsia:user-owned — app navigation rendered by SiteNav/SiteFooter and read by
// the sitemap. Edit it as pages are added or removed.
// This list is a convenience, not module registration.

export type NavGroup = 'primary' | 'secondary' | 'footer';

export interface NavItem {
  /** Visible link text. */
  label: string;
  /** App route, e.g. '/' or '/dashboard'. */
  href: string;
  /** Where it renders: top-nav 'primary'/'secondary', or 'footer'. */
  group: NavGroup;
  /** Group `primary` items into a dropdown: items sharing a `menu` value collapse
   *  into one "<menu> ⌄" top-bar slot (e.g. `menu: 'Resources'` on Blog/Docs/
   *  Changelog). Keeps the bar short. Ignored for 'secondary'/'footer'. */
  menu?: string;
  /** Optional titled group for footer links. */
  footerGroup?: string;
  /** When true, render only if a session exists (see site-nav.tsx). */
  requiresAuth?: boolean;
  /** Sort key within a group (ascending); unordered items fall to the end. */
  order?: number;
}

// Keep the bar short: ~3-5 primary slots, group the tail with `menu`, push the
// rest to 'footer' (SiteNav overflows extras into a "More" dropdown). Example:
//   { label: 'Pricing', href: '/pricing', group: 'primary' },
//   { label: 'Blog',    href: '/blog',    group: 'primary', menu: 'Resources' },
//   { label: 'Docs',    href: '/docs',    group: 'primary', menu: 'Resources' },
//   { label: 'Sign in', href: '/login',   group: 'secondary' },
export const navItems: NavItem[] = [
  { label: 'Invoice generator', href: '/invoice', group: 'primary', order: 0 },
  { label: 'Budget planner', href: '/budget', group: 'primary', order: 1 },
  { label: 'How it works', href: '/#how-it-works', group: 'primary', order: 2 },
  { label: 'Plans', href: '/#pricing', group: 'primary', order: 3 },
  { label: 'Contact', href: '/contact', group: 'primary', order: 4 },
  { label: 'PaidQuick Pro', href: '/pro', group: 'secondary', requiresAuth: true, order: 0 },
  { label: 'Pro workspace', href: '/dashboard', group: 'secondary', requiresAuth: true, order: 1 },
  { label: 'Questions', href: '/#faq', group: 'footer', footerGroup: 'Company', order: 0 },
  { label: 'Contact', href: '/contact', group: 'footer', footerGroup: 'Company', order: 1 },
  { label: 'PaidQuick Pro', href: '/pro', group: 'footer', footerGroup: 'Product', order: 2 },
  { label: 'Choose a plan', href: '/upgrade', group: 'footer', footerGroup: 'Product', order: 2.2 },
  {
    label: 'Compare invoicing apps',
    href: '/compare',
    group: 'footer',
    footerGroup: 'Product',
    order: 2.5,
  },
  { label: 'Español', href: '/es', group: 'footer', footerGroup: 'Product', order: 2.6 },
  { label: 'Privacy Policy', href: '/privacy', group: 'footer', footerGroup: 'Company', order: 3 },
  { label: 'Terms of Service', href: '/terms', group: 'footer', footerGroup: 'Company', order: 4 },
  {
    label: 'Invoice guide',
    href: '/blog/how-to-create-an-invoice',
    group: 'footer',
    footerGroup: 'Guides',
    order: 5,
  },
  {
    label: 'Invoice templates',
    href: '/invoice-templates',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.5,
  },
  {
    label: 'Estimate templates',
    href: '/estimate-templates',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.6,
  },
  {
    label: 'Lawn care estimate template',
    href: '/estimate-template/lawn-care',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.6,
  },
  {
    label: 'Pressure washing estimate template',
    href: '/estimate-template/pressure-washing',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.7,
  },
  {
    label: 'Painting estimate template',
    href: '/estimate-template/painting',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.8,
  },
  {
    label: 'Cleaning estimate template',
    href: '/estimate-template/cleaning',
    group: 'footer',
    footerGroup: 'Templates',
    order: 5.9,
  },
  {
    label: 'Budgeting guide',
    href: '/blog/freelancer-monthly-budget',
    group: 'footer',
    footerGroup: 'Guides',
    order: 6,
  },
  {
    label: 'Payment apps guide',
    href: '/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle',
    group: 'footer',
    footerGroup: 'Guides',
    order: 6.5,
  },
  {
    label: 'Invoice checklist',
    href: '/blog/3-things-every-invoice-needs-to-get-paid-faster',
    group: 'footer',
    footerGroup: 'Guides',
    order: 6.6,
  },
  {
    label: 'Writing invoices guide',
    href: '/blog/how-to-write-an-invoice-that-makes-payment-clear',
    group: 'footer',
    footerGroup: 'Guides',
    order: 6.7,
  },
  {
    label: 'Contractor invoice guide',
    href: '/blog/contractor-invoice-essentials',
    group: 'footer',
    footerGroup: 'Guides',
    order: 6.8,
  },
  { label: 'Blog', href: '/blog', group: 'footer', footerGroup: 'Guides', order: 7 },
  { label: 'Help', href: '/help', group: 'footer', footerGroup: 'Company', order: 8 },
  { label: 'About', href: '/about', group: 'footer', footerGroup: 'Company', order: 0.5 },
  {
    // Zero-width space after "@" lets the address wrap in the narrow two-column phone footer.
    label: 'support@\u200Bpaidquickapp.com',
    href: 'mailto:support@paidquickapp.com',
    group: 'footer',
    footerGroup: 'Company',
    order: 1.5,
  },
  {
    label: 'Lawn care',
    href: '/for/lawn-care',
    group: 'footer',
    footerGroup: 'For your trade',
    order: 9,
  },
  {
    label: 'Cleaning',
    href: '/for/cleaning',
    group: 'footer',
    footerGroup: 'For your trade',
    order: 9.1,
  },
  {
    label: 'Pressure washing',
    href: '/for/pressure-washing',
    group: 'footer',
    footerGroup: 'For your trade',
    order: 9.2,
  },
  {
    label: 'Handyman',
    href: '/for/handyman',
    group: 'footer',
    footerGroup: 'For your trade',
    order: 9.3,
  },
  { label: 'All trades', href: '/for', group: 'footer', footerGroup: 'For your trade', order: 9.9 },
];
