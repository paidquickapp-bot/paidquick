// @polsia:user-owned — shared, local payment-provider mark presentation.

import { CreditCard, FileText, Landmark } from 'lucide-react';
import type { PaymentMethodKey } from '@/lib/contracts/invoice-payments';

type BrandedPaymentMethod = Exclude<PaymentMethodKey, 'bankTransfer' | 'check'>;

const logoSources: Partial<Record<BrandedPaymentMethod, string>> = {
  cashApp: '/payment-providers/cash-app.svg',
  paypal: '/payment-providers/paypal.svg',
  venmo: '/payment-providers/venmo.svg',
  stripePaymentLink: '/payment-providers/stripe.svg',
  squarePaymentLink: '/payment-providers/square.svg',
  zelle: '/payment-providers/zelle.svg',
};

export type PaymentProviderStyle = {
  color: string;
  accentColor: string;
};

export const paymentProviderStyles: Partial<Record<PaymentMethodKey, PaymentProviderStyle>> = {
  cashApp: { color: '#00D64F', accentColor: '#00D64F' },
  venmo: { color: '#008CFF', accentColor: '#008CFF' },
  paypal: { color: '#003087', accentColor: '#009CDE' },
  stripePaymentLink: { color: '#635BFF', accentColor: '#635BFF' },
  squarePaymentLink: { color: '#000000', accentColor: '#000000' },
  zelle: { color: '#6D1ED4', accentColor: '#6D1ED4' },
};

export function getPaymentProviderStyle(methodKey: PaymentMethodKey | string) {
  return paymentProviderStyles[methodKey as PaymentMethodKey];
}

export type PaymentProviderLogoProps = {
  methodKey: PaymentMethodKey | (string & {});
  label: string;
  decorative?: boolean;
  className?: string;
};

export function PaymentProviderLogo({
  methodKey,
  label,
  decorative = true,
  className,
}: PaymentProviderLogoProps) {
  const source = logoSources[methodKey as BrandedPaymentMethod];
  const providerStyle = getPaymentProviderStyle(methodKey);
  const classNames = ['payment-provider-logo', className].filter(Boolean).join(' ');
  const logoStyle = {
    display: 'inline-grid',
    flex: '0 0 auto',
    width: '1.75rem',
    height: '1.75rem',
    placeItems: 'center',
  } as const;

  const providerLogoStyle = {
    ...logoStyle,
    color: providerStyle?.color,
  };

  if (source) {
    return (
      <span
        className={classNames}
        style={providerLogoStyle}
        aria-hidden={decorative || undefined}
        title={decorative ? undefined : label}
      >
        <span
          style={{
            width: '100%',
            height: '100%',
            background:
              providerStyle && providerStyle.color !== providerStyle.accentColor
                ? `linear-gradient(135deg, ${providerStyle.color} 0 58%, ${providerStyle.accentColor} 58%)`
                : providerStyle?.color,
            maskImage: `url(${source})`,
            maskPosition: 'center',
            maskRepeat: 'no-repeat',
            maskSize: 'contain',
            WebkitMaskImage: `url(${source})`,
            WebkitMaskPosition: 'center',
            WebkitMaskRepeat: 'no-repeat',
            WebkitMaskSize: 'contain',
          }}
        />
      </span>
    );
  }

  const GenericIcon =
    methodKey === 'bankTransfer' ? Landmark : methodKey === 'check' ? FileText : CreditCard;
  return (
    <span
      className={classNames}
      style={providerLogoStyle}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
    >
      <GenericIcon
        style={{ width: '1.35rem', height: '1.35rem', strokeWidth: 1.8, color: 'currentColor' }}
      />
    </span>
  );
}
