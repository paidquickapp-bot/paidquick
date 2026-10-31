// Runs hourly; the route only pays out on the 1st of the month (UTC) and is idempotent per month.
import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Referral payouts',
  routePath: '/api/internal/referrals/payouts',
});
