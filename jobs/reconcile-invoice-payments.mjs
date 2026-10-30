import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Invoice payment reconciliation',
  routePath: '/api/internal/invoice-payments/reconcile',
});
