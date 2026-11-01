// @polsia:user-owned — Pro owner control: job photos and attachments (permits, receipts) on a
// saved invoice, opened from the dashboard invoice list.
'use client';

import { Camera } from 'lucide-react';
import { useState } from 'react';
import { JobAttachmentsManager } from '@/components/custom/job-attachments-manager';
import { useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export function InvoiceJobPhotosDialog({
  invoiceId,
  invoiceNumber,
  photoCount = 0,
}: {
  invoiceId: string;
  invoiceNumber: string;
  /** Count from the dashboard list, shown until the dialog loads the real list. */
  photoCount?: number;
}) {
  const { language } = useUiLanguage();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(photoCount);
  const es = language === 'es';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Camera aria-hidden="true" />
          {count > 0
            ? `${es ? 'Fotos y archivos' : 'Photos & files'} (${count})`
            : es
              ? 'Agregar fotos o archivos'
              : 'Add photos or files'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {es ? 'Fotos y archivos' : 'Photos & attachments'} · {invoiceNumber}
          </DialogTitle>
          <DialogDescription>
            {es
              ? 'Se muestran en la factura en línea de tu cliente y en el PDF.'
              : 'They show on your client’s online invoice and in the PDF.'}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <JobAttachmentsManager
            target={{ type: 'invoice', id: invoiceId }}
            language={es ? 'es' : 'en'}
            onCountChange={setCount}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
