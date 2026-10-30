import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Recurring invoice run',
  routePath: '/api/internal/recurring-invoices/run',
});
