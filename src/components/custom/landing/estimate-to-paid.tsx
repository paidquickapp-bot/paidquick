// @polsia:user-owned — app-specific estimate-to-paid homepage showcase.
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import styles from './estimate-to-paid.module.css';

type EstimateStep = {
  title: string;
  description: string;
  tag?: string;
};

const steps: EstimateStep[] = [
  {
    title: 'Create your estimate',
    description: 'Add the scope, line items and price in under a minute.',
  },
  {
    title: 'Send it to your client',
    description: 'They get a secure link that works on any phone. No app or account needed.',
  },
  {
    title: 'Client approves & pays the deposit',
    tag: 'Deposit',
    description:
      'One tap to approve. Ask for a set deposit before you start, so you never front the cost of a job.',
  },
  {
    title: 'Do the work',
    description:
      'The job is marked approved, so you know exactly what was agreed before you start.',
  },
  {
    title: 'Turn the estimate into an invoice',
    tag: '1 click',
    description:
      'No retyping. The deposit is already credited, so the invoice shows only the remaining balance.',
  },
  {
    title: "Track the balance until it's paid",
    description:
      'See paid, pending and owed at a glance on your Money Owed dashboard, with reminders that go out for you.',
  },
];

export function EstimateToPaid() {
  return (
    <section className={styles.section} aria-labelledby="estimate-to-paid-heading">
      <div className={styles.intro}>
        <p className={styles.pill}>HOW IT WORKS · CAPTURE STATUS</p>
        <h2 id="estimate-to-paid-heading">
          <span>One job. One link.</span> <em>From estimate to balance due.</em>
        </h2>
        <p className={styles.description}>
          Quote the job, collect your deposit up front, do the work, then turn the same estimate
          into an invoice. PaidQuick credits the deposit and tracks what&apos;s still owed, so you
          never do the math or chase the wrong amount.
        </p>
      </div>

      <div className={styles.content}>
        <ol className={styles.timeline}>
          {steps.map((step, index) => (
            <li className={styles.step} key={step.title}>
              <span className={styles.stepMarker} aria-hidden="true">
                {index + 1}
              </span>
              <div className={styles.stepCopy}>
                <h3>
                  {step.title}
                  {step.tag && <span className={styles.stepTag}>{step.tag}</span>}
                </h3>
                <p>{step.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <aside className={styles.captureNotice} aria-label="Requested product capture status">
          <span className={styles.captureNoticeLabel}>Exact workflow capture unavailable</span>
          <h3>The genuine $1,000 painting workflow is not available in this build.</h3>
          <p>
            No genuine PaidQuick screen or recording currently on file shows a $1,000 estimate, a
            $250 deposit, and a $750 remaining invoice. The existing captures use different sample
            amounts, so they are not presented as this requested flow and no substitute UI is shown.
          </p>
          <p>
            Smallest next step: provide one genuine PaidQuick capture of that exact flow, then this
            notice can be replaced with the real product screen.
          </p>
          <p className={styles.captureNoticeBoundary}>
            Customer payments are processed by the selected payment provider, not by PaidQuick.
            PaidQuick does not hold or process those customer funds.
          </p>
        </aside>
      </div>

      <div className={styles.actions}>
        <Button asChild className={styles.trialButton}>
          <Link href="/pro?plan=monthly">Get paid with one tap (Pro)</Link>
        </Button>
        <Button asChild variant="outline" className={styles.demoButton}>
          <Link href="#demo">View genuine captures currently on file</Link>
        </Button>
      </div>
    </section>
  );
}
