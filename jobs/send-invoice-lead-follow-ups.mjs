import { runInternalPost } from './internal-post.mjs';

await runInternalPost({
  jobName: 'Invoice lead follow-up run',
  routePath: '/api/internal/invoice-lead-follow-ups/run',
});
