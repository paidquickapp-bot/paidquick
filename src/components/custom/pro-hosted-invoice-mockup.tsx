// @polsia:user-owned — static, fictional hosted-invoice preview for the Pro page.

'use client';

import { CalendarDays, FileText, LockKeyhole } from 'lucide-react';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import styles from './pro-page.module.css';

const methods = [
  { key: 'venmo', name: 'Venmo', detail: 'Illustrative provider destination' },
  { key: 'cashApp', name: 'Cash App', detail: 'Illustrative provider destination' },
  { key: 'paypal', name: 'PayPal', detail: 'Illustrative provider destination' },
  { key: 'zelle', name: 'Zelle', detail: 'Payment instructions' },
] as const;

export function ProHostedInvoiceMockup() {
  return (
    <div className={styles.mockupStage}>
      <div className={styles.mockupGlow} aria-hidden="true" />
      <div
        className={styles.phone}
        role="img"
        aria-label="Illustrative PaidQuick hosted invoice preview"
      >
        <div className={styles.phoneTop} aria-hidden="true">
          <span />
        </div>
        <div className={styles.phoneScreen}>
          <div className={styles.mockupHeader}>
            <div>
              <p className={styles.invoiceKicker}>PaidQuick hosted invoice</p>
              <h2>INV-1001</h2>
            </div>
            <FileText className={styles.invoiceIcon} aria-hidden="true" />
          </div>
          <article className={styles.invoicePaper} aria-labelledby="mockup-invoice-heading">
            <div className={styles.paperHeader}>
              <div>
                <p className={styles.paperKicker}>Invoice</p>
                <h3 id="mockup-invoice-heading">INV-1001</h3>
              </div>
              <span className={styles.sampleBadge}>Sample</span>
            </div>
            <dl className={styles.invoiceMeta}>
              <div>
                <dt>From</dt>
                <dd>Sample Studio</dd>
              </div>
              <div>
                <dt>Bill to</dt>
                <dd>Sample Client</dd>
              </div>
              <div>
                <dt>Issue date</dt>
                <dd>
                  <CalendarDays aria-hidden="true" /> 06/18/2026
                </dd>
              </div>
              <div>
                <dt>Due date</dt>
                <dd>
                  <CalendarDays aria-hidden="true" /> 06/25/2026
                </dd>
              </div>
            </dl>
            <div className={styles.invoiceLine}>
              <div>
                <strong>Sample design service</strong>
                <span>1 × $480.00</span>
              </div>
              <strong>$480.00</strong>
            </div>
            <div className={styles.invoiceTotal}>
              <span>Total due</span>
              <strong>$480.00</strong>
            </div>
            <div className={styles.invoiceStatus}>
              <span>Invoice status</span>
              <strong>Pending payment</strong>
              <small>$0.00 paid · $480.00 remaining</small>
            </div>
            <section className={styles.payNow} aria-labelledby="mockup-pay-heading">
              <div className={styles.payNowHeading}>
                <div>
                  <h4 id="mockup-pay-heading">Pay Now</h4>
                  <p>Pay directly through your selected provider.</p>
                </div>
                <LockKeyhole aria-hidden="true" />
              </div>
              <div className={styles.methodGrid}>
                {methods.map((method) => (
                  <div className={styles.methodCard} key={method.name}>
                    <div>
                      <span className={styles.methodTitle}>
                        <PaymentProviderLogo
                          methodKey={method.key}
                          label={method.name}
                          className={styles.methodLogo}
                        />
                        <strong>{method.name}</strong>
                      </span>
                      <span>{method.detail}</span>
                    </div>
                    <button type="button" disabled aria-label={`${method.name} preview button`}>
                      {method.name === 'Zelle' ? 'View instructions' : `Pay with ${method.name}`}
                    </button>
                  </div>
                ))}
              </div>
              <p className={styles.mockupNote}>
                Preview only — payment buttons are inactive in this example.
              </p>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
