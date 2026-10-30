import { describe, expect, it } from 'vitest';
import { createInvoiceUsageLookup } from '@/lib/business/invoice-usage-lookup';
import type { InvoiceUsageResponse } from '@/lib/contracts/invoice-usage';

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const firstRecipientUsage: InvoiceUsageResponse = {
  activePro: false,
  limit: 3,
  used: 1,
  remaining: 2,
  periodKey: '2026-10',
};

const secondRecipientUsage: InvoiceUsageResponse = {
  activePro: false,
  limit: 3,
  used: 2,
  remaining: 1,
  periodKey: '2026-10',
};

describe('recipient-specific invoice usage lookups', () => {
  it('normalizes each recipient and ignores an earlier lookup that completes last', async () => {
    const first = deferred<InvoiceUsageResponse>();
    const second = deferred<InvoiceUsageResponse>();
    const requestedEmails: (string | null)[] = [];
    const lookup = createInvoiceUsageLookup((email) => {
      requestedEmails.push(email);
      return email === 'first@example.test' ? first.promise : second.promise;
    });

    const firstResult = lookup.load(' First@Example.Test ');
    const secondResult = lookup.load('SECOND@example.test');

    expect(requestedEmails).toEqual(['first@example.test', 'second@example.test']);

    second.resolve(secondRecipientUsage);
    await expect(secondResult).resolves.toEqual({
      status: 'success',
      email: 'second@example.test',
      usage: secondRecipientUsage,
    });

    first.resolve(firstRecipientUsage);
    await expect(firstResult).resolves.toEqual({ status: 'stale' });
  });

  it('invalidates a previous recipient as soon as the changed address is invalid', async () => {
    const earlier = deferred<InvoiceUsageResponse>();
    const lookup = createInvoiceUsageLookup(() => earlier.promise);
    const previousResult = lookup.load('first@example.test');

    await expect(lookup.load('not-an-email')).resolves.toEqual({ status: 'invalid' });
    earlier.resolve(firstRecipientUsage);
    await expect(previousResult).resolves.toEqual({ status: 'stale' });
  });
});
