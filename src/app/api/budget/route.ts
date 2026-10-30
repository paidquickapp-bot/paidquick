// @polsia:user-owned — anonymous budget REST boundary.
import 'server-only';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { recordProductEvent } from '@/lib/business/product-events';
import { BudgetPlan } from '@/lib/contracts/budget';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

const BUDGET_COOKIE = 'paidquick_budget_key';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 730;
const BUDGET_ACTION_HEADER = 'x-paidquick-budget-action';
const EXPLICIT_SAVE_ACTION = 'explicit-save';

function newAnonymousKey(): string {
  return randomBytes(32).toString('hex');
}

function validAnonymousKey(value: string | undefined): value is string {
  return Boolean(value && /^[a-f0-9]{64}$/.test(value));
}

async function resolveAnonymousKey(): Promise<{ key: string; isNew: boolean }> {
  const cookieStore = await cookies();
  const existingKey = cookieStore.get(BUDGET_COOKIE)?.value;
  if (validAnonymousKey(existingKey)) return { key: existingKey, isNew: false };
  return { key: newAnonymousKey(), isNew: true };
}

function withBudgetCookie(response: NextResponse, key: string, isNew: boolean): NextResponse {
  if (isNew) {
    response.cookies.set({
      name: BUDGET_COOKIE,
      value: key,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    });
  }
  return response;
}

function storedPlan(value: unknown) {
  const parsed = BudgetPlan.safeParse(value);
  if (!parsed.success) throw new Error('Stored budget data failed validation');
  return parsed.data;
}

async function resolveTelemetryUserId(): Promise<string | undefined> {
  try {
    return (await getSessionUser())?.id;
  } catch {
    // An unavailable session should not turn an otherwise valid save into a
    // missing anonymous telemetry event.
    return undefined;
  }
}

export async function GET() {
  try {
    const { key, isNew } = await resolveAnonymousKey();
    const plan = await prisma.budgetPlan.findUnique({ where: { anonymousKey: key } });
    const payload = plan
      ? storedPlan({ income: plan.income, bills: plan.bills })
      : BudgetPlan.parse({ income: [], bills: [] });
    return withBudgetCookie(NextResponse.json(payload), key, isNew);
  } catch {
    return NextResponse.json({ error: 'Unable to load your budget.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { errors: { plan: 'Send a valid JSON budget plan.' } },
        { status: 400 },
      );
    }

    const parsed = BudgetPlan.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || 'plan';
        if (!errors[field]) errors[field] = issue.message;
      }
      return NextResponse.json({ errors }, { status: 400 });
    }

    const { key, isNew } = await resolveAnonymousKey();
    const saved = await prisma.budgetPlan.upsert({
      where: { anonymousKey: key },
      create: { anonymousKey: key, income: parsed.data.income, bills: parsed.data.bills },
      update: { income: parsed.data.income, bills: parsed.data.bills },
    });
    if (request.headers.get(BUDGET_ACTION_HEADER) === EXPLICIT_SAVE_ACTION) {
      try {
        const userId = await resolveTelemetryUserId();
        await recordProductEvent({ event: 'budget_saved' }, userId);
      } catch {
        // Budget saves must remain successful when telemetry is unavailable.
      }
    }
    const payload = storedPlan({ income: saved.income, bills: saved.bills });
    return withBudgetCookie(NextResponse.json(payload), key, isNew);
  } catch {
    return NextResponse.json({ error: 'Unable to save your budget.' }, { status: 500 });
  }
}
