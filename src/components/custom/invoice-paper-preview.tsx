// @polsia:user-owned — on-screen invoice/estimate preview that mirrors the PDF templates.
'use client';

import Image from 'next/image';
import type { CSSProperties } from 'react';
import {
  localizedInvoicePaymentTerms,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import {
  accentTextOnWhite,
  defaultTemplateAccent,
  INK_HEX,
  mixHex,
  readableTextOn,
  relativeLuminance,
} from '@/lib/business/invoice-templates';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  formatLayoutDate,
  formatLayoutMoney,
  formatLayoutQuantity,
  formatTaxRate,
  type InvoiceLayout,
  invoiceLayoutCopy,
  layoutAccent,
} from '@/lib/pdf/invoice-layout';
import styles from './invoice-editor.module.css';

interface InvoicePaperPreviewProps {
  layout: InvoiceLayout;
  kind: 'invoice' | 'estimate';
  language: DocumentLanguage;
  footer: string;
}

const CONTRACTOR_DARK = '#111827';

function contrastOnDark(accent: string): string {
  const la = relativeLuminance(accent);
  const ld = relativeLuminance(CONTRACTOR_DARK);
  return (Math.max(la, ld) + 0.05) / (Math.min(la, ld) + 0.05) >= 3 ? accent : '#FFFFFF';
}

function splitDetails(value: string): string[] {
  return value
    .split(/\s*\|\s*|\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function InvoicePaperPreview({ layout, kind, language, footer }: InvoicePaperPreviewProps) {
  const template = layout.template;
  const copy = invoiceLayoutCopy(kind, language);
  const accent = layoutAccent(layout, defaultTemplateAccent(template));
  const onAccent = readableTextOn(accent);
  const money = (cents: number) => formatLayoutMoney(cents, layout.currency);
  const date = (value: string) => (value ? formatLayoutDate(value, language) : '—');
  const terms = layout.paymentTerms
    ? localizedInvoicePaymentTerms(layout.paymentTerms, language)
    : '';
  const meta = [
    { label: copy.number, value: layout.number },
    { label: copy.issueDate, value: date(layout.issueDate) },
    { label: copy.dueDate, value: date(layout.dueDate) },
    ...(terms ? [{ label: copy.terms, value: terms }] : []),
  ];
  const vars = {
    '--pq-accent': accent,
    '--pq-on-accent': onAccent,
    '--pq-accent-text': accentTextOnWhite(accent),
    '--pq-tint':
      template === 'contractor' || template === 'minimal'
        ? '#F4F5F7'
        : mixHex(accent, '#FFFFFF', 0.92),
    '--pq-zebra':
      template === 'minimal' || template === 'bold' || template === 'contractor'
        ? '#F5F6F8'
        : mixHex(accent, '#FFFFFF', 0.95),
    '--pq-th-fill': template === 'minimal' ? '#1F2937' : accent,
    '--pq-th-text': template === 'minimal' ? '#FFFFFF' : onAccent,
    '--pq-dark-title': contrastOnDark(accent),
    '--pq-ink': INK_HEX,
  } as CSSProperties;
  const title =
    template === 'minimal' ? copy.title.charAt(0) + copy.title.slice(1).toLowerCase() : copy.title;
  const notes = layout.notes
    .split('\n')
    .map((line) => localizedPaymentInstructionText(line, language))
    .join('\n')
    .trim();
  const balanceCents = kind === 'estimate' ? layout.totalCents : layout.balanceDueCents;
  const metaInBox = template === 'classic' || template === 'bold';
  const darkHeader = template === 'modern' || template === 'contractor';

  const brand = (
    <div className={styles.pqBrand}>
      {layout.logoDataUrl ? (
        <span className={darkHeader ? styles.pqLogoChip : undefined}>
          <Image
            src={layout.logoDataUrl}
            alt="Invoice logo"
            width={120}
            height={48}
            className={styles.pqLogo}
            unoptimized
          />
        </span>
      ) : null}
      <p className={styles.pqBusiness}>{layout.business.name}</p>
      {template === 'contractor' || (template === 'modern' && !layout.logoDataUrl) ? (
        <p className={styles.pqBusinessDetail}>
          {splitDetails(layout.business.contact).join(' · ')}
        </p>
      ) : null}
    </div>
  );

  const metaBox = (
    <dl className={styles.pqMetaBox}>
      {meta.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className={`${styles.paper} ${styles[`pq_${template}`] ?? ''}`} style={vars}>
      {template === 'bold' ? (
        <div className={styles.pqSidebar} aria-hidden="true">
          <span>{copy.title}</span>
        </div>
      ) : null}
      <div className={styles.pqSheet}>
        <header className={styles.pqHead}>
          {brand}
          <div className={styles.pqTitleBlock}>
            {template === 'bold' ? (
              <>
                <p className={styles.pqKicker}>
                  {kind === 'estimate' ? copy.estimateTotal : copy.balanceDue}
                </p>
                <p className={styles.pqHeroAmount}>{money(balanceCents)}</p>
              </>
            ) : (
              <>
                <p className={styles.pqTitle}>{title}</p>
                {darkHeader || template === 'minimal' ? (
                  <p className={styles.pqNumber}>
                    {template === 'minimal' ? layout.number : `# ${layout.number}`}
                  </p>
                ) : null}
              </>
            )}
            {metaInBox ? metaBox : null}
          </div>
        </header>
        {template === 'contractor' ? <div className={styles.pqHazard} aria-hidden="true" /> : null}
        <div className={styles.pqContent}>
          {metaInBox ? null : (
            <dl className={styles.pqMetaStrip}>
              {meta.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className={styles.pqParties}>
            {[
              { label: copy.from, party: layout.business },
              {
                label: kind === 'estimate' ? copy.preparedFor : copy.billTo,
                party: layout.client,
              },
            ].map(({ label, party }) => (
              <section key={label}>
                <h4>{label}</h4>
                <p className={styles.pqPartyName}>{party.name || '—'}</p>
                {[...splitDetails(party.contact), ...splitDetails(party.address)].map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </section>
            ))}
          </div>
          {template === 'contractor' && notes ? (
            <div className={styles.pqJob}>
              <h4>{copy.jobProject}</h4>
              <p>{notes}</p>
            </div>
          ) : null}
          {layout.lineItems.length > 0 ? (
            <table className={styles.pqTable}>
              <thead>
                <tr>
                  <th>{copy.description}</th>
                  <th>{copy.qty}</th>
                  <th>{copy.rate}</th>
                  <th>{copy.amount}</th>
                </tr>
              </thead>
              <tbody>
                {layout.lineItems.map((item, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: preview rows have no stable id here
                  <tr key={index}>
                    <td>{item.description}</td>
                    <td>{formatLayoutQuantity(item.quantity)}</td>
                    <td>{money(item.unitAmountCents)}</td>
                    <td>{money(item.amountCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.emptyPreview}>Add a line item to see it here.</p>
          )}
          <div className={styles.pqBottom}>
            {layout.paymentInstructions.length > 0 ? (
              <div className={styles.pqPay}>
                <h4>{copy.howToPay}</h4>
                {layout.paymentInstructions.map((item) => (
                  <div key={`${item.label}-${item.value}`}>
                    <strong>{localizedPaymentMethodLabel(item.label, language)}</strong>
                    {item.value ? <span>{item.value}</span> : null}
                    {item.detail ? (
                      <small>{localizedPaymentInstructionText(item.detail, language)}</small>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <div />
            )}
            <div className={styles.pqTotals}>
              <div>
                <span>{copy.subtotal}</span>
                <span>{money(layout.subtotalCents)}</span>
              </div>
              {layout.discountCents > 0 ? (
                <div className={styles.discountRow}>
                  <span>{copy.discount}</span>
                  <span>-{money(layout.discountCents)}</span>
                </div>
              ) : null}
              {layout.taxRatePercent > 0 || layout.taxCents !== 0 ? (
                <div>
                  <span>
                    {copy.tax} ({formatTaxRate(layout.taxRatePercent)})
                  </span>
                  <span>{money(layout.taxCents)}</span>
                </div>
              ) : null}
              <div className={styles.pqTotalRow}>
                <span>{copy.total}</span>
                <span>{money(layout.totalCents)}</span>
              </div>
              {kind === 'estimate' && layout.depositCents ? (
                <div>
                  <span>{copy.depositRequested}</span>
                  <span>{money(layout.depositCents)}</span>
                </div>
              ) : null}
              <div className={styles.pqBalance}>
                <span>
                  <strong>{kind === 'estimate' ? copy.estimateTotal : copy.balanceDue}</strong>
                  {kind === 'invoice' && layout.dueDate ? (
                    <small>
                      {copy.dueBy} {date(layout.dueDate)}
                    </small>
                  ) : null}
                </span>
                <span className={styles.pqBalanceAmount}>{money(balanceCents)}</span>
              </div>
            </div>
          </div>
          {notes && template !== 'contractor' ? (
            <div className={styles.pqNotes}>
              <h4>{copy.notes}</h4>
              <p>{notes}</p>
            </div>
          ) : null}
        </div>
        <footer className={styles.pqFoot}>
          <span>{footer}</span>
          <span>{copy.page(1, 1)}</span>
        </footer>
      </div>
    </div>
  );
}
