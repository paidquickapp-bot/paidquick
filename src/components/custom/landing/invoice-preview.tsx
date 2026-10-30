// @polsia:user-owned — supplied product capture presented as the hero visual.
'use client';

import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import type { HeroSection } from '@/lib/business/landing/types';
import type { PaymentMethodKey } from '@/lib/contracts/invoice-payments';
import styles from './invoice-preview.module.css';
import { LandingImage } from './landing-image';
import { ScreenshotLightbox } from './screenshot-lightbox';

const providers = [
  { key: 'venmo', label: 'Venmo' },
  { key: 'cashApp', label: 'Cash App' },
  { key: 'zelle', label: 'Zelle' },
  { key: 'paypal', label: 'PayPal' },
  { key: 'stripePaymentLink', label: 'Stripe' },
  { key: 'squarePaymentLink', label: 'Square' },
] as const satisfies ReadonlyArray<{ key: PaymentMethodKey; label: string }>;

type InvoicePreviewProps = { media: HeroSection['media'] };

export function PaymentProviderRail() {
  return (
    <section className={styles.providerRail} aria-label="Supported payment destinations">
      <p className={styles.providerLabel}>Use the payment destination you already have</p>
      <div className={styles.providerMarks}>
        {providers.map((provider) => (
          <span className={styles.providerMark} key={provider.key}>
            <PaymentProviderLogo methodKey={provider.key} label={provider.label} />
            <span className={styles.providerName}>{provider.label}</span>
          </span>
        ))}
      </div>
      <p className={styles.providerDisclaimer}>
        Customer payments are processed by the selected payment provider, not by PaidQuick.
        PaidQuick does not hold or process those customer funds.
      </p>
    </section>
  );
}

export function InvoicePreview({ media }: InvoicePreviewProps) {
  if (!media?.src) return null;

  return (
    <figure className={styles.preview} aria-label={media.alt}>
      <div className={styles.invoiceStage}>
        <ScreenshotLightbox src={media.src} alt={media.alt} className={styles.captureTrigger}>
          <div className={styles.phoneFrame}>
            <span className={styles.phoneSpeaker} aria-hidden="true" />
            <div className={styles.frameViewport}>
              <LandingImage
                src={media.src}
                alt={media.alt}
                fill
                sizes="(max-width: 760px) 88vw, (max-width: 1100px) 56vw, 540px"
                className={styles.captureImage}
                priority
                unoptimized
              />
            </div>
          </div>
        </ScreenshotLightbox>
      </div>
      <figcaption className={styles.caption}>
        {media.caption ?? 'A client-ready hosted invoice with clear payment choices.'}
      </figcaption>
    </figure>
  );
}
