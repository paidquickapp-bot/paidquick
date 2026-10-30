import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Invoice reminder run',
  routePath: '/api/internal/invoice-reminders/run',
});
