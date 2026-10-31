// @polsia:user-owned — detect social-app in-app browsers (TikTok, Instagram, Facebook).
//
// Most ad traffic arrives inside these webviews, where file downloads are less
// reliable than in Safari or Chrome. Used only to show a gentle fallback hint.

const IN_APP_BROWSER =
  /TikTok|musical_ly|Bytedance|BytedanceWebview|Instagram|FBAN|FBAV|FB_IAB|Messenger/i;

export function isInAppBrowser(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && IN_APP_BROWSER.test(userAgent));
}
