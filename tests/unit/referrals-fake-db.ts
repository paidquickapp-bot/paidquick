// In-memory stand-in for the Prisma models the Refer & Earn modules use (unit tests only).

type Row = Record<string, unknown> & { id: string };
type Where = Record<string, unknown>;

function matchesValue(value: unknown, condition: unknown): boolean {
  if (condition === null) return value === null || value === undefined;
  if (condition instanceof Date) {
    return value instanceof Date && value.getTime() === condition.getTime();
  }
  if (typeof condition !== 'object') return value === condition;
  const c = condition as Record<string, unknown>;
  if ('in' in c) return (c.in as unknown[]).includes(value);
  if ('not' in c) return !matchesValue(value, c.not);
  if ('equals' in c) {
    return c.mode === 'insensitive'
      ? String(value).toLowerCase() === String(c.equals).toLowerCase()
      : value === c.equals;
  }
  const n = value instanceof Date ? value.getTime() : (value as number);
  const v = (x: unknown) => (x instanceof Date ? x.getTime() : (x as number));
  if ('lte' in c && !(n <= v(c.lte))) return false;
  if ('lt' in c && !(n < v(c.lt))) return false;
  if ('gte' in c && !(n >= v(c.gte))) return false;
  if ('gt' in c && !(n > v(c.gt))) return false;
  return true;
}

export function matches(row: Row, where: Where | undefined): boolean {
  if (!where) return true;
  for (const [key, condition] of Object.entries(where)) {
    if (key === 'OR') {
      if (!(condition as Where[]).some((part) => matches(row, part))) return false;
      continue;
    }
    if (key === 'AND') {
      if (!(condition as Where[]).every((part) => matches(row, part))) return false;
      continue;
    }
    if (
      key.includes('_') &&
      typeof condition === 'object' &&
      condition !== null &&
      !(condition instanceof Date) &&
      !('in' in condition)
    ) {
      // compound unique, e.g. userId_periodKey
      if (!matches(row, condition as Where)) return false;
      continue;
    }
    if (!matchesValue(row[key], condition)) return false;
  }
  return true;
}

class UniqueError extends Error {
  code = 'P2002';
}

let counter = 0;

function applyData(row: Row, data: Record<string, unknown>) {
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value === 'object' && 'increment' in (value as object)) {
      row[key] = ((row[key] as number) ?? 0) + ((value as { increment: number }).increment ?? 0);
    } else {
      row[key] = value;
    }
  }
}

export function createTable(
  name: string,
  options: { unique?: string[][]; defaults?: Record<string, unknown> } = {},
) {
  const rows: Row[] = [];
  const checkUnique = (candidate: Row, self?: Row) => {
    for (const fields of options.unique ?? []) {
      const clash = rows.find(
        (row) =>
          row !== self &&
          fields.every(
            (field) =>
              candidate[field] !== undefined &&
              candidate[field] !== null &&
              row[field] === candidate[field],
          ),
      );
      if (clash) throw new UniqueError(`Unique constraint failed on ${name}.${fields.join('+')}`);
    }
  };
  return {
    rows,
    async findUnique({ where }: { where: Where }) {
      return rows.find((row) => matches(row, where)) ?? null;
    },
    async findFirst({ where }: { where?: Where } = {}) {
      return rows.find((row) => matches(row, where)) ?? null;
    },
    async findMany({ where }: { where?: Where } = {}) {
      return rows.filter((row) => matches(row, where));
    },
    async count({ where }: { where?: Where } = {}) {
      return rows.filter((row) => matches(row, where)).length;
    },
    async create({ data }: { data: Record<string, unknown> }) {
      counter += 1;
      const row: Row = {
        id: `${name}-${counter}`,
        createdAt: new Date(),
        ...(options.defaults ?? {}),
        ...data,
      } as Row;
      checkUnique(row);
      rows.push(row);
      return row;
    },
    async update({ where, data }: { where: Where; data: Record<string, unknown> }) {
      const row = rows.find((candidate) => matches(candidate, where));
      if (!row) throw new Error(`${name} not found`);
      applyData(row, data);
      return row;
    },
    async updateMany({ where, data }: { where?: Where; data: Record<string, unknown> }) {
      const found = rows.filter((row) => matches(row, where));
      for (const row of found) applyData(row, data);
      return { count: found.length };
    },
    async upsert({
      where,
      create,
      update,
    }: {
      where: Where;
      create: Record<string, unknown>;
      update: Record<string, unknown>;
    }) {
      const row = rows.find((candidate) => matches(candidate, where));
      if (row) {
        applyData(row, update);
        return row;
      }
      return this.create({ data: create });
    },
    async groupBy({
      by,
      where,
      _sum,
    }: {
      by: string[];
      where?: Where;
      _sum: Record<string, boolean>;
    }) {
      const groups = new Map<string, { key: Row; sums: Record<string, number> }>();
      for (const row of rows.filter((candidate) => matches(candidate, where))) {
        const key = by.map((field) => String(row[field])).join('|');
        const group = groups.get(key) ?? {
          key: Object.fromEntries(by.map((field) => [field, row[field]])) as Row,
          sums: {},
        };
        for (const field of Object.keys(_sum)) {
          group.sums[field] = (group.sums[field] ?? 0) + ((row[field] as number) ?? 0);
        }
        groups.set(key, group);
      }
      return [...groups.values()].map((group) => ({ ...group.key, _sum: group.sums }));
    },
  };
}

export function createFakeDb() {
  return {
    user: createTable('user', { unique: [['email']] }),
    qaUserAccount: createTable('qa', { unique: [['userId']] }),
    proTrial: createTable('trial', { unique: [['userId']] }),
    referralCode: createTable('code', {
      unique: [['userId'], ['code']],
      defaults: { language: 'en' },
    }),
    referralClick: createTable('click'),
    referral: createTable('referral', { unique: [['referredUserId']] }),
    referralEarning: createTable('earning', {
      unique: [['stripeEventId']],
      defaults: { payoutId: null, voidReason: null, clawbackOfId: null, paidAt: null },
    }),
    referralPayout: createTable('payout', {
      unique: [['userId', 'periodKey']],
      defaults: { attempts: 0, error: null, creditCents: null },
    }),
    referralPayoutAccount: createTable('account', {
      unique: [['userId']],
      defaults: {
        stripeAccountId: null,
        payoutsEnabled: false,
        detailsSubmitted: false,
        preferredMethod: 'cash',
        lastError: null,
      },
    }),
    referralCursor: createTable('cursor'),
    referralPayoutRun: createTable('run', { unique: [['periodKey']] }),
  };
}

export type FakeDb = ReturnType<typeof createFakeDb>;
