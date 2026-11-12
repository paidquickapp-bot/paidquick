// @polsia:user-owned — English-language control for customer-facing document output.
'use client';

import { useDashboardCopy } from '@/components/custom/ui-language';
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
  const copy = useDashboardCopy().documentLanguage;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {copy.label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as DocumentLanguage)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        disabled={disabled}
      >
        <option value="en">{copy.english}</option>
        <option value="es">{copy.spanish}</option>
      </select>
      <p className="text-xs text-muted-foreground">{copy.help}</p>
    </div>
  );
}

const toggleOptions: { value: DocumentLanguage; label: string; lang: string }[] = [
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'es', label: 'Español', lang: 'es' },
];

/** Prominent two-button switch for the customer-facing document language. */
export function DocumentLanguageToggle({
  value,
  onChange,
  label = 'Invoice language',
  disabled = false,
  className = '',
}: {
  value: DocumentLanguage;
  onChange: (value: DocumentLanguage) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <fieldset className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${className}`}>
      <legend className="float-left mr-3 text-sm font-semibold">{label}</legend>
      <div className="inline-flex rounded-full border border-border bg-background p-0.5">
        {toggleOptions.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              lang={option.lang}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`min-h-9 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
