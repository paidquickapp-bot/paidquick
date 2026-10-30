// @polsia:user-owned — English-language control for customer-facing document output.
'use client';

import type { DocumentLanguage } from '@/lib/contracts/document-language';

export function DocumentLanguageSelect({
  id,
  value,
  onChange,
  disabled = false,
}: {
  id: string;
  value: DocumentLanguage;
  onChange: (value: DocumentLanguage) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Customer document language
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as DocumentLanguage)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        disabled={disabled}
      >
        <option value="en">English</option>
        <option value="es">Spanish</option>
      </select>
      <p className="text-xs text-muted-foreground">
        This changes customer-facing document content only. Your workspace stays in English.
      </p>
    </div>
  );
}
