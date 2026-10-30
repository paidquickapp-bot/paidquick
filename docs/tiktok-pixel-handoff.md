# PaidQuick TikTok browser pixel handoff

This integration is the follow-up run after the homepage/free-invoice copy work and is intended to land before the signup journey test.

## Shipped boundary

- Browser Pixel ID: `DBBCDNJC77U73JC3S9A0`.
- Loading is consent-gated. The default is no pixel script and no TikTok browser event. Visitors can allow or decline optional tracking and can reopen `Privacy choices` later.
- Public app routes use the pixel through the root shell. `/login` is excluded as a non-funnel authentication entry so unauthenticated admin/dashboard redirects cannot start tracking; `/admin`, `/admin/*`, `/dashboard`, and `/dashboard/*` are also excluded. The signup route remains eligible. The future `/tiktok` route is covered automatically when it is added under the same app shell; it is not present in this checkout.
- The integration sends browser pixel calls only. There is no Events API request, access token, provider secret, server-side TikTok delivery, or TikTok server SDK. The adapter is isolated in `src/lib/business/tiktok-pixel.ts` so an owner-authorized future Events API implementation can be added as a separate server-side boundary without changing these browser consent decisions.

## Browser event map

| PaidQuick transition | TikTok browser event | Success boundary |
| --- | --- | --- |
| Landing/public page view | `PageView` | One page call per client-side pathname transition after consent |
| Free-trial CTA click | `ClickButton` | Existing CTA click marker; no product workflow is changed |
| Registration start | `RegistrationStart` | Existing signup form submit, before the auth request |
| Completed registration | `CompleteRegistration` | Only after Better Auth returns without an error |
| Trial activation | `StartTrial` | Only after the existing `/api/pro/verify` response is `confirmed` and active |
| Free-invoice email request | `SubmitForm` | Only after the existing challenge-email API succeeds; resends are not double-counted in that form instance |
| Free-invoice email verification | `EmailVerification` | Only after the existing server confirmation and delivery workflow redirects to the success page |
| Invoice email sent | `InvoiceEmailSent` | Hosted invoices: only after the existing send API succeeds. Free invoices: only after confirmed delivery redirects to the success page |

`RegistrationStart`, `EmailVerification`, and `InvoiceEmailSent` are intentionally descriptive browser event names for the owner to confirm in TikTok Events Manager. No event carries invoice contents, passwords, email addresses, or other contact values.

## TikTok Events Manager validation

On a published environment:

1. Open TikTok Events Manager, select Pixel ID `DBBCDNJC77U73JC3S9A0`, and open the platform's test/debug event view.
2. In a fresh browser context, load `/`, `/invoice`, `/privacy`, and `/tiktok` once that route exists. Confirm that no pixel request occurs before consent, then choose `Allow TikTok measurement` and confirm the browser base script and one page-view event.
3. Repeat with `Decline optional tracking`; confirm no TikTok script or event request is made. Reload with the stored refusal and confirm it remains off. Reopen `Privacy choices`, allow tracking, and confirm the next eligible page can initialize.
4. Exercise each funnel action once: the free-trial CTA, a failed registration, a successful registration, confirmed trial activation, a successful free-invoice email request, successful email verification, and a successful invoice email delivery. Confirm the expected event names and the non-PII parameters in the table above.
5. Check Diagnostics and deduplication in Events Manager. A failed registration must not produce `CompleteRegistration`; a failed API response must not produce the corresponding confirmed lifecycle event.
6. Compare the app's existing first-party ProductEvent counts and workflow results with TikTok blocked or unavailable. They should remain unchanged.
7. Confirm the browser events are present in the Pixel stream and that the Events API stream is intentionally absent. Do not add an Events API access token until the owner supplies authorized credentials and explicitly scopes that follow-up.

## Local checks

- `bash .agents/verify.sh`: passed production build and Biome lint. The helper reported its ownership pre-check as skipped because its internal `git add` step was unavailable in this sandbox; no ownership violation was reported by the build/lint run.
- Local browser network matrix: passed refusal (zero TikTok requests), accepted and previously accepted consent (Pixel ID request on `/`, `/invoice`, `/privacy`, and `/signup`), and zero TikTok requests for `/admin`, `/admin/analytics`, and `/dashboard`, including unauthenticated redirects to `/login`.
- Local browser queue check: passed one CTA `ClickButton`, one `RegistrationStart` for a deliberately failed signup, and zero `CompleteRegistration` for that failed signup.
- Local visual capture: passed root, invoice, privacy, signup, and Pro desktop/mobile screenshots; the 320px browser check passed with no horizontal overflow and a visible trial CTA.
- `/tiktok`: not verifiable as a route because this checkout returns 404. No replacement route was created.
- Provider-backed email verification, free-invoice delivery, authenticated invoice sending, and Stripe trial confirmation were not executed end-to-end in this disposable sandbox.
