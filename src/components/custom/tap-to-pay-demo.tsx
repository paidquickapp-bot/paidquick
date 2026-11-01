// @polsia:user-owned — ~10s looping "tap to pay" phone illustration (pure CSS, sample data).
//
// A fictional hosted invoice: the client taps "Pay with Venmo" and the invoice flips to Paid.
// No video, no JavaScript timers: one CSS timeline drives every layer. With
// prefers-reduced-motion the final Paid state is shown statically.
import { Check } from 'lucide-react';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import { cn } from '@/lib/utils';
import styles from './tap-to-pay-demo.module.css';

const methods = [
  { key: 'venmo', label: 'Venmo' },
  { key: 'cashApp', label: 'Cash App' },
  { key: 'paypal', label: 'PayPal' },
  { key: 'zelle', label: 'Zelle' },
] as const;

function FingerIcon() {
  return (
    <svg viewBox="0 0 48 64" width="44" height="58" aria-hidden="true" focusable="false">
      <path
        d="M18 6a5 5 0 0 1 10 0v22l3-.6a5 5 0 0 1 3.9 1L42 34a8 8 0 0 1 2.6 7.6L42 54a10 10 0 0 1-9.8 8H22a10 10 0 0 1-8-4L4.4 45.6a4.5 4.5 0 0 1 6.8-5.8L18 46V6Z"
        fill="#fff"
        stroke="#0b1b33"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TapToPayDemo({ className }: { className?: string }) {
  return (
    <figure className={cn(styles.stage, className)}>
      <div
        className={styles.phone}
        role="img"
        aria-label="Animated example: a client opens a PaidQuick invoice for $640.93 on their phone, taps Pay with Venmo, and the invoice shows Paid. Sample data."
      >
        <div className={styles.screen} aria-hidden="true">
          <div className={styles.notch} />
          <div className={styles.statusBar}>
            <span>9:41</span>
            <span className={styles.signal} />
          </div>

          <div className={styles.header}>
            <span className={styles.logo}>GL</span>
            <span className={styles.headerText}>
              <strong>Green Lawn Care</strong>
              <span>Invoice INV-1042</span>
            </span>
            <span className={styles.pillStack}>
              <span className={cn(styles.pill, styles.pillDue)}>Unpaid</span>
              <span className={cn(styles.pill, styles.pillPaid)}>
                Paid <Check size={12} strokeWidth={3} />
              </span>
            </span>
          </div>

          <div className={styles.amount}>
            <span>Amount due</span>
            <strong>$640.93</strong>
          </div>

          <ul className={styles.methods}>
            {methods.map((method) => (
              <li
                key={method.key}
                className={cn(styles.method, method.key === 'venmo' && styles.methodTarget)}
              >
                <span className={styles.methodLogo}>
                  <PaymentProviderLogo methodKey={method.key} label={method.label} />
                </span>
                <span className={styles.methodLabel}>Pay with {method.label}</span>
                {method.key === 'venmo' ? (
                  <>
                    <span className={styles.methodCheck}>
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <span className={styles.ripple} />
                    <span className={styles.finger}>
                      <FingerIcon />
                    </span>
                  </>
                ) : null}
              </li>
            ))}
          </ul>

          <div className={styles.toast}>
            <span className={styles.toastIcon}>
              <Check size={18} strokeWidth={3} />
            </span>
            <span className={styles.toastText}>
              <strong>Paid ✓</strong>
              <span>$640.93 sent with Venmo</span>
            </span>
          </div>
        </div>
      </div>
      <figcaption className={styles.caption}>Sample invoice · tap to pay with Pro</figcaption>
    </figure>
  );
}
