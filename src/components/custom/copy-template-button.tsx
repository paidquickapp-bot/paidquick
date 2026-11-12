// @polsia:user-owned — small copy button for the "customer not paying" letter templates.
'use client';

import { Check, Copy } from 'lucide-react';
import posthog from 'posthog-js';
import { useState } from 'react';

export function CopyTemplateButton({
  text,
  label,
  copiedLabel,
  templateId,
}: {
  text: string;
  label: string;
  copiedLabel: string;
  templateId: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    try {
      if (posthog.__loaded) posthog.capture('not_paid_template_copied', { template: templateId });
    } catch {
      // ignore
    }
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Copy aria-hidden="true" className="size-4" />
      )}
      {copied ? copiedLabel : label}
    </button>
  );
}
