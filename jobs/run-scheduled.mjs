// Entry point for the DigitalOcean scheduled jobs.
//   node jobs/run-scheduled.mjs frequent  -> every 15 minutes (payment + referral reconciliation)
//   node jobs/run-scheduled.mjs hourly    -> reminders, recurring invoices, follow-ups,
//                                            referral payouts (acts on the 1st of the month only)
// Each task runs in its own process; one failure does not stop the others.

import { spawnSync } from 'node:child_process';

const TASKS = {
  frequent: [
    ['node', ['jobs/reconcile-invoice-payments.mjs']],
    ['node', ['jobs/reconcile-referrals.mjs']],
  ],
  hourly: [
    ['node', ['jobs/send-invoice-reminders.mjs']],
    ['node', ['jobs/send-recurring-invoices.mjs']],
    ['node', ['jobs/send-invoice-lead-follow-ups.mjs']],
    ['npx', ['tsx', '--conditions=react-server', 'jobs/send-pro-trial-reminders.ts']],
    ['npx', ['tsx', '--conditions=react-server', 'jobs/send-pro-holiday-access-reminders.ts']],
    ['npx', ['tsx', '--conditions=react-server', 'jobs/send-pro-holiday-renewal-reminders.ts']],
    ['node', ['jobs/run-referral-payouts.mjs']],
  ],
};

const group = process.argv[2];
const tasks = TASKS[group];
if (!tasks) {
  console.error(`Usage: node jobs/run-scheduled.mjs <${Object.keys(TASKS).join('|')}>`);
  process.exit(2);
}

let failures = 0;
for (const [command, args] of tasks) {
  const label = args[args.length - 1];
  const started = Date.now();
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (result.status === 0) {
    console.log(`[ok] ${label} (${seconds}s)`);
  } else {
    failures += 1;
    console.error(`[failed] ${label} exit=${result.status ?? result.signal} (${seconds}s)`);
  }
}
process.exit(failures ? 1 : 0);
