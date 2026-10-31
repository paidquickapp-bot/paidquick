// @polsia:user-owned — copy / WhatsApp / text-message actions for a hosted invoice or estimate link.
'use client';

import { Check, Copy, MessageCircle, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { buildSmsUrl, buildWhatsAppUrl } from '@/lib/business/share-links';

export function ShareLinkActions({
  url,
  message,
  phone,
  showCopy = true,
  size = 'sm',
  className = '',
}: {
  url: string;
  /** Prefilled message (in the customer's document language) that includes `url`. */
  message: string;
  phone?: string | null;
  showCopy?: boolean;
  size?: 'sm' | 'default';
  className?: string;
}) {
  const copy = useUiCopy().share;
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(copy.copyFailed);
    }
  }

  return (
    <fieldset className={`flex flex-wrap items-center gap-2 ${className}`}>
      <legend className="sr-only">{copy.shareGroup}</legend>
      {showCopy ? (
        <Button type="button" variant="outline" size={size} onClick={() => void copyLink()}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? copy.copied : copy.copyLink}
        </Button>
      ) : null}
      <Button asChild type="button" variant="outline" size={size}>
        <a href={buildWhatsAppUrl(message, phone)} target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden="true" />
          {copy.whatsapp}
        </a>
      </Button>
      <Button asChild type="button" variant="outline" size={size}>
        <a href={buildSmsUrl(message, phone)}>
          <MessageSquareText aria-hidden="true" />
          {copy.sms}
        </a>
      </Button>
    </fieldset>
  );
}
