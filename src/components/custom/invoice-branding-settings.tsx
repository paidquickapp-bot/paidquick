// @polsia:user-owned — Pro-only invoice branding preference island.

'use client';

import { LoaderCircle, Palette, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import Image from 'next/image';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import {
  invoiceAccentColorSchema,
  invoiceBrandingResponseSchema,
  invoiceBrandingUpdateSchema,
} from '@/lib/contracts/invoice-branding';

const DEFAULT_INVOICE_ACCENT = '#1A1A1F';

type LoadState = 'loading' | 'ready' | 'error' | 'unauthorized' | 'not-pro';
type FieldErrors = Record<string, string>;

function apiStatus(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = /\((\d{3})\)/.exec(error.message);
  return match?.[1] ? Number(match[1]) : null;
}

function serverErrors(error: unknown): FieldErrors {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return {};
  const cause = error.cause as { errors?: unknown };
  if (!cause.errors || typeof cause.errors !== 'object' || Array.isArray(cause.errors)) return {};
  return Object.fromEntries(
    Object.entries(cause.errors).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

function isValidAccent(value: string): boolean {
  return invoiceAccentColorSchema.safeParse(value).success;
}

export function InvoiceBrandingSettings() {
  const [color, setColor] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [hidePaidQuickFooter, setHidePaidQuickFooter] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoadState('loading');
    setFieldErrors({});
    try {
      const result = await apiFetch('/api/invoice-branding', {
        schema: invoiceBrandingResponseSchema,
      });
      setColor(result.invoiceAccentColor ?? '');
      setLogoDataUrl(result.logoDataUrl);
      setLogoName(result.logoDataUrl ? 'Saved logo' : null);
      setHidePaidQuickFooter(result.hidePaidQuickFooter);
      setLoadState('ready');
    } catch (error) {
      const status = apiStatus(error);
      setLoadState(status === 401 ? 'unauthorized' : status === 403 ? 'not-pro' : 'error');
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setSaved(false);
    if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
      setFieldErrors({ logoDataUrl: 'Choose a PNG or JPEG logo.' });
      return;
    }
    if (file.size > 512 * 1024) {
      setFieldErrors({ logoDataUrl: 'Choose a logo smaller than 512 KiB.' });
      return;
    }
    setFieldErrors({});
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setFieldErrors({ logoDataUrl: 'That logo could not be read.' });
        return;
      }
      setLogoDataUrl(reader.result);
      setLogoName(file.name);
    };
    reader.onerror = () => setFieldErrors({ logoDataUrl: 'That logo could not be read.' });
    reader.readAsDataURL(file);
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(false);
    setFieldErrors({});
    const parsed = invoiceBrandingUpdateSchema.safeParse({
      invoiceAccentColor: color.trim() === '' ? null : color,
      logoDataUrl,
      hidePaidQuickFooter,
    });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && !errors[field]) errors[field] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const result = await apiFetch('/api/invoice-branding', {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
        schema: invoiceBrandingResponseSchema,
      });
      setColor(result.invoiceAccentColor ?? '');
      setLogoDataUrl(result.logoDataUrl);
      setHidePaidQuickFooter(result.hidePaidQuickFooter);
      setSaved(true);
      toast.success('Invoice branding saved');
    } catch (error) {
      const status = apiStatus(error);
      if (status === 401) setLoadState('unauthorized');
      else if (status === 403) setLoadState('not-pro');
      const errors = serverErrors(error);
      setFieldErrors(
        Object.keys(errors).length > 0
          ? errors
          : { form: 'We could not save these settings. Your last saved branding is unchanged.' },
      );
      toast.error('Could not save invoice branding');
    } finally {
      setSaving(false);
    }
  };

  const description = 'Add a logo and choose an accent color for new Pro invoice documents.';

  if (loadState === 'loading') {
    return (
      <DashboardCard
        title="Invoice branding"
        description={description}
        action={<Palette className="size-5 text-primary" aria-hidden="true" />}
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading your private setting…
        </div>
      </DashboardCard>
    );
  }

  if (loadState === 'unauthorized' || loadState === 'not-pro') {
    return (
      <DashboardCard
        title="Invoice branding"
        description={description}
        action={<Palette className="size-5 text-primary" aria-hidden="true" />}
      >
        <p className="text-sm text-muted-foreground">
          This private setting is available only to an active PaidQuick Pro member.
        </p>
      </DashboardCard>
    );
  }

  if (loadState === 'error') {
    return (
      <DashboardCard
        title="Invoice branding"
        description={description}
        action={<Palette className="size-5 text-primary" aria-hidden="true" />}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-destructive" role="alert">
            We could not load your private setting.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadSettings()}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </div>
      </DashboardCard>
    );
  }

  const pickerValue = isValidAccent(color) ? color : DEFAULT_INVOICE_ACCENT;
  const usingDefault = color === '';

  return (
    <DashboardCard
      title="Invoice branding"
      description={description}
      action={<Palette className="size-5 text-primary" aria-hidden="true" />}
    >
      <form onSubmit={(event) => void saveSettings(event)} className="grid gap-5">
        <div className="grid gap-2">
          <label htmlFor="invoice-branding-logo" className="text-sm font-medium">
            Logo
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              id="invoice-branding-logo"
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleLogoChange}
              aria-invalid={Boolean(fieldErrors.logoDataUrl)}
              aria-describedby="invoice-branding-logo-help invoice-branding-logo-error"
              disabled={saving}
              className="min-w-0 flex-1"
            />
            {logoDataUrl ? (
              <div className="flex items-center gap-2">
                <Image
                  src={logoDataUrl}
                  alt="Selected invoice logo"
                  width={96}
                  height={48}
                  unoptimized
                  className="h-12 w-24 rounded border border-border object-contain"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLogoDataUrl(null);
                    setLogoName(null);
                    setSaved(false);
                  }}
                  disabled={saving}
                >
                  Remove
                </Button>
              </div>
            ) : null}
          </div>
          <p id="invoice-branding-logo-help" className="text-xs text-muted-foreground">
            PNG or JPEG, up to 512 KiB. {logoName ? `Selected: ${logoName}` : 'No logo selected.'}
          </p>
          {fieldErrors.logoDataUrl ? (
            <p id="invoice-branding-logo-error" className="text-sm text-destructive" role="alert">
              {fieldErrors.logoDataUrl}
            </p>
          ) : null}
        </div>

        <div className="grid gap-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="grid gap-2">
              <label htmlFor="invoice-accent-picker" className="text-sm font-medium">
                Accent color
              </label>
              <Input
                id="invoice-accent-picker"
                type="color"
                value={pickerValue}
                onChange={(event) => {
                  setColor(event.target.value.toUpperCase());
                  setFieldErrors({});
                  setSaved(false);
                }}
                className="h-11 w-20 cursor-pointer p-1"
                aria-label="Invoice accent color picker"
                disabled={saving}
              />
            </div>
            <div className="grid min-w-0 flex-1 gap-2">
              <label htmlFor="invoice-accent-value" className="text-sm font-medium">
                Six-digit hex value
              </label>
              <Input
                id="invoice-accent-value"
                value={color}
                onChange={(event) => {
                  setColor(event.target.value);
                  setFieldErrors({});
                  setSaved(false);
                }}
                placeholder={DEFAULT_INVOICE_ACCENT}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(fieldErrors.invoiceAccentColor)}
                aria-describedby="invoice-accent-error"
                disabled={saving}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {usingDefault ? (
              <>
                Using the neutral default: <code>{DEFAULT_INVOICE_ACCENT}</code>
              </>
            ) : (
              <>
                Current accent: <code>{color.toUpperCase()}</code>
              </>
            )}
          </p>
          {fieldErrors.invoiceAccentColor ? (
            <p id="invoice-accent-error" className="text-sm text-destructive" role="alert">
              {fieldErrors.invoiceAccentColor}
            </p>
          ) : null}
          {!usingDefault ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              onClick={() => {
                setColor('');
                setSaved(false);
                setFieldErrors({});
              }}
              disabled={saving}
            >
              <RotateCcw aria-hidden="true" /> Use neutral
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {fieldErrors.form ? (
            <p className="text-sm text-destructive" role="alert">
              {fieldErrors.form}
            </p>
          ) : saved ? (
            <output className="text-sm text-primary" aria-live="polite">
              Saved for your account.
            </output>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={saving}>
            {saving ? (
              <LoaderCircle className="animate-spin motion-reduce:animate-none" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            {saving ? 'Saving…' : 'Save branding'}
          </Button>
        </div>
      </form>
    </DashboardCard>
  );
}
