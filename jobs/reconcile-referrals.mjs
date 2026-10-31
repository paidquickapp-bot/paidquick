import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Referral earnings reconciliation',
  routePath: '/api/internal/referrals/reconcile',
});
