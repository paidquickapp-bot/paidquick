// @polsia:user-owned — client-side QR code for a hosted invoice link.
'use client';

import Image from 'next/image';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import type { HostedInvoiceQr } from '@/lib/business/hosted-invoice-qr';

export function InvoiceQrCode({
  qr,
  language = 'en',
  className,
}: {
  qr: HostedInvoiceQr;
  language?: 'en' | 'es';
  className?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setDataUrl(null);
    setFailed(false);
    void QRCode.toDataURL(qr.value, {
      errorCorrectionLevel: 'H',
      margin: 4,
      width: 320,
      color: { dark: '#111827', light: '#ffffff' },
    })
      .then((nextDataUrl) => {
        if (active) setDataUrl(nextDataUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [qr.value]);

  return (
    <section className={className} aria-labelledby="invoice-qr-heading">
      <div>
        <p id="invoice-qr-heading" className="text-sm font-semibold">
          {language === 'es'
            ? 'Abra esta factura en su teléfono'
            : 'Open this invoice on your phone'}
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{qr.label}</p>
      </div>
      {dataUrl ? (
        <Image
          src={dataUrl}
          alt={`${language === 'es' ? 'Código QR' : 'QR code'}. ${qr.label}`}
          width={192}
          height={192}
          unoptimized
          className="size-48 max-w-full rounded-md border border-slate-200 bg-white p-2"
        />
      ) : failed ? (
        <div className="grid gap-2 rounded-md border border-dashed border-slate-300 bg-white p-3 text-sm">
          <p>
            {language === 'es'
              ? 'La vista previa del código QR no está disponible.'
              : 'QR preview is unavailable.'}
          </p>
          <a className="font-medium text-primary underline" href={qr.value}>
            {language === 'es' ? 'Abrir factura directamente' : 'Open hosted invoice directly'}
          </a>
        </div>
      ) : (
        <output
          className="grid size-48 max-w-full place-items-center rounded-md border border-slate-200 bg-white text-center text-xs text-slate-600"
          aria-label={
            language === 'es' ? 'Generando código QR de la factura' : 'Generating invoice QR code'
          }
        >
          {language === 'es' ? 'Generando código QR…' : 'Generating QR code…'}
        </output>
      )}
    </section>
  );
}
