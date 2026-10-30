// @polsia:user-owned — brand identity. Edit freely. `site.ts` re-exports
// siteName/siteDescription; `manifest.ts` + `opengraph-image.tsx` read `brandVisual`.

export const siteName = 'PaidQuick';
export const siteDescription =
  'PaidQuick helps U.S. freelancers send clear invoices, get client approval, route Pay Now clicks to their own payment providers, and use free invoice and budget tools.';

// Set only when the owner supplies the exact Google Search Console code.
export const googleSiteVerificationCode = '';

// PWA + social-share colors. HEX only (CSS variables aren't readable here) — set
// them to match the theme you define in src/app/brand-theme.css. The starter
// values are achromatic placeholders, not a palette.
export const brandVisual = {
  /** PWA browser-UI / status-bar color — usually your background or primary. */
  themeColor: '#fffaf4',
  /** PWA splash + install background. */
  backgroundColor: '#fffaf4',
  /** Social-share (OG/Twitter) image. */
  og: {
    background: '#fffaf4',
    foreground: '#252321',
    /** Second line under the site name; '' hides it. */
    tagline: 'Let clients pay through the provider you already use.',
    /** Optional https PNG/JPEG background photo; '' keeps the plain-color card. */
    image: '',
  },
} as const;
