// @polsia:user-owned — configure better-auth here (spread into betterAuth() by @/lib/auth).
// Add emailAndPassword options, plugins, session, socialProviders, databaseHooks, etc.
// Framework owns db/secret/baseURL/admin(), verified-owner bootstrap, and disables
// session cookie caching so verification/role changes appear on the next session read.
// Verification delivery through the email module and sendOnSignUp are provided
// by auth.ts. Override emailVerification here only for intentional customization.
// The supplied profile and admin screens expose a resend button. Email/password
// owners receive admin access only after following their verification link.
// A verified social-provider email can also bootstrap the owner.
//
// Welcome email / signup side-effect (runs alongside the owner-admin grant — install `email`):
//   import { sendEmail } from '@/lib/email/send';
//   databaseHooks: { user: { create: { after: async (user) => {
//     await sendEmail({ to: user.email, subject: 'Welcome', html: '<p>Welcome!</p>' }).catch(() => {});
//   } } } },
// Add a plugin: `plugins: [organization()]` (admin() is added for you).
//
// Per-user fields (a `username`, profile, prefs): don't add a column to `User` (auth.prisma
// is locked) or use `user.additionalFields` (needs that locked column). Make a user-owned
// `prisma/schema/profile.prisma` (model UserProfile { userId String @unique /* fields */ },
// scalar userId) and create the row at signup:
//   import { prisma } from '@/lib/db';
//   databaseHooks: { user: { create: { after: async (user) => {
//     await prisma.userProfile.create({ data: { userId: user.id } }).catch(() => {});
//   } } } },

import type { BetterAuthOptions } from 'better-auth';
import { recordAccountSignupConsentAndAlert } from '@/lib/business/account-marketing-consent';
import { campaignAttributionMetadata } from '@/lib/business/campaign-attribution';
import { capturePostHogServerEvent, isPostHogExcludedEmail } from '@/lib/business/posthog';
import {
  getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders,
  recordProductEvent,
} from '@/lib/business/product-events';
import { pendingQaUserAccount } from '@/lib/business/qa-account-creation';
import { attributeReferralAtSignup } from '@/lib/business/referrals';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { passwordResetEmail, verificationEmail, welcomeEmail } from '@/lib/email/templates';
import { PASSWORD_RESET_CALLBACK_PATH } from '@/lib/password-reset';

function canonicalizeAppUrl(value: string): URL {
  const parsed = new URL(value);
  if (parsed.hostname === 'paidquickapp.com') {
    parsed.hostname = 'www.paidquickapp.com';
  }
  return parsed;
}

const canonicalOrigin = canonicalizeAppUrl(
  process.env.BETTER_AUTH_URL ?? 'https://www.paidquickapp.com',
).origin;

function canonicalVerificationUrl(url: string): string {
  return canonicalizeAppUrl(url).toString();
}

const resetEndpointPrefix = '/api/auth/reset-password/';

function canonicalResetUrl(url: string): string {
  const parsedUrl = new URL(url);
  const rawToken = parsedUrl.pathname.startsWith(resetEndpointPrefix)
    ? parsedUrl.pathname.slice(resetEndpointPrefix.length)
    : '';
  const callbackUrl = parsedUrl.searchParams.get('callbackURL');

  if (!rawToken || rawToken.includes('/') || callbackUrl !== PASSWORD_RESET_CALLBACK_PATH) {
    throw new Error('Better Auth returned a malformed password reset URL.');
  }

  let token: string;
  try {
    token = decodeURIComponent(rawToken);
  } catch {
    throw new Error('Better Auth returned a malformed password reset token.');
  }

  if (!token || token.includes('/') || token.includes('\\')) {
    throw new Error('Better Auth returned a malformed password reset token.');
  }

  return `${canonicalOrigin}${PASSWORD_RESET_CALLBACK_PATH}?token=${encodeURIComponent(token)}`;
}

export const authConfig: BetterAuthOptions = {
  emailAndPassword: {
    enabled: true,
    resetPasswordTokenExpiresIn: 3600,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const resetUrl = canonicalResetUrl(url);
      await sendAcceptedEmail({
        to: user.email,
        ...passwordResetEmail({ name: user.name, resetUrl }),
      }).catch(() => undefined);
    },
  },
  // Better Auth's default in-memory storage is process-local. This explicit
  // rule governs each instance; production-wide enforcement needs shared
  // secondary storage supplied by the platform.
  rateLimit: {
    enabled: true,
    customRules: {
      '/request-password-reset': { window: 60, max: 3 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          const pendingQaAccount = pendingQaUserAccount(user.email);
          if (pendingQaAccount) {
            await prisma.qaUserAccount.upsert({
              where: { userId: user.id },
              create: {
                userId: user.id,
                email: user.email,
                kind: pendingQaAccount.kind,
                createdByUserId: pendingQaAccount.createdByUserId,
              },
              update: {
                email: user.email,
                kind: pendingQaAccount.kind,
                createdByUserId: pendingQaAccount.createdByUserId,
              },
            });
          }

          const requestHeaders = context?.headers;
          // Refer & Earn: store referrer -> new account once, from the first-party pq_ref cookie.
          await attributeReferralAtSignup(user, requestHeaders).catch(() => undefined);
          const visitorId = getVisitorIdFromHeaders(requestHeaders);
          const campaignMetadata = campaignAttributionMetadata(
            getCampaignAttributionFromHeaders(requestHeaders),
          );
          const userAgent = requestHeaders?.get('user-agent');
          const signupEvent = {
            event: 'signup' as const,
            ...(visitorId ? { visitorId } : {}),
            ...(Object.keys(campaignMetadata).length > 0 ? { metadata: campaignMetadata } : {}),
          };
          await recordProductEvent(
            signupEvent,
            user.id,
            ...(visitorId || userAgent ? [{ userAgent }] : []),
          ).catch(() => undefined);
          // PostHog: the registration funnel's goal event. distinct_id = user.id, the same id the
          // browser identifies with, so it joins the visitor's earlier page views.
          if (!pendingQaAccount && !isPostHogExcludedEmail(user.email)) {
            // Not awaited: analytics must never slow down or block a registration.
            void capturePostHogServerEvent('signup_completed', user.id, {
              ...campaignMetadata,
              ...(visitorId ? { polsia_visitor_id: visitorId } : {}),
            });
          }
          await recordAccountSignupConsentAndAlert(user, context?.headers).catch(() => undefined);
          await sendAcceptedEmail({
            to: user.email,
            ...welcomeEmail({
              name: user.name,
              ctaUrl: `${canonicalOrigin}/invoice`,
            }),
          }).catch(() => undefined);
        },
      },
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    afterEmailVerification: async (user, request) => {
      const requestHeaders = request?.headers;
      const visitorId = getVisitorIdFromHeaders(requestHeaders);
      const userAgent = requestHeaders?.get('user-agent');
      const verificationEvent = {
        event: 'email_verified' as const,
        ...(visitorId ? { visitorId } : {}),
      };
      await recordProductEvent(
        verificationEvent,
        user.id,
        ...(visitorId || userAgent ? [{ userAgent }] : []),
      ).catch(() => undefined);
      if (!isPostHogExcludedEmail(user.email)) {
        void capturePostHogServerEvent('email_verified', user.id);
      }
    },
    sendVerificationEmail: async ({ user, url }) => {
      try {
        await sendAcceptedEmail({
          to: user.email,
          ...verificationEmail({
            name: user.name,
            verificationUrl: canonicalVerificationUrl(url),
          }),
        });
      } catch {
        throw new Error('Verification email was not delivered.');
      }
    },
  },
};
