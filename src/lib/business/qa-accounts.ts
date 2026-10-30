// @polsia:user-owned — QA account lifecycle, limited to explicit QA markers.
import 'server-only';

import { randomUUID } from 'node:crypto';
import { auth } from '@/lib/auth';
import { withPendingQaUserAccount } from '@/lib/business/qa-account-creation';
import type { QaAccount, QaAccountCreate } from '@/lib/contracts/qa-accounts';
import { prisma } from '@/lib/db';

const QA_EMAIL_SUFFIX = '@example.invalid';

function isAdminRole(role: string | null) {
  return role?.split(',').some((item) => item.trim() === 'admin') ?? false;
}

function generatedQaEmail(kind: string) {
  return `qa-${kind.replaceAll('_', '-')}-${randomUUID()}${QA_EMAIL_SUFFIX}`;
}

export async function listQaAccounts(): Promise<QaAccount[]> {
  const [userMarkers, clientMarkers] = await Promise.all([
    prisma.qaUserAccount.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.qaClientAccount.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);

  const userIds = userMarkers.map((marker) => marker.userId);
  const savedClientIds = clientMarkers.map((marker) => marker.savedClientId);
  const ownerIds = [...new Set(clientMarkers.map((marker) => marker.ownerUserId))];
  const [users, clients, owners] = await Promise.all([
    userIds.length > 0 ? prisma.user.findMany({ where: { id: { in: userIds } } }) : [],
    savedClientIds.length > 0
      ? prisma.savedClient.findMany({ where: { id: { in: savedClientIds } } })
      : [],
    ownerIds.length > 0 ? prisma.user.findMany({ where: { id: { in: ownerIds } } }) : [],
  ]);

  const userById = new Map(users.map((user) => [user.id, user]));
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const ownerById = new Map(owners.map((owner) => [owner.id, owner]));

  const qaUsers: QaAccount[] = userMarkers.map((marker) => {
    const user = userById.get(marker.userId);
    return {
      id: marker.id,
      userId: marker.userId,
      kind: marker.kind === 'pro_business' ? 'pro_business' : 'free_user',
      name: user?.name ?? 'Deleted QA user',
      email: user?.email ?? marker.email,
      createdAt: marker.createdAt.toISOString(),
    };
  });
  const qaClients: QaAccount[] = clientMarkers.map((marker) => {
    const client = clientById.get(marker.savedClientId);
    const owner = ownerById.get(marker.ownerUserId);
    return {
      id: marker.id,
      savedClientId: marker.savedClientId,
      ownerUserId: marker.ownerUserId,
      ownerName: owner?.name ?? 'Deleted QA business',
      kind: 'client',
      name: client?.name ?? 'Deleted QA client',
      company: client?.company ?? null,
      email: client?.email ?? null,
      createdAt: marker.createdAt.toISOString(),
    };
  });

  return [...qaUsers, ...qaClients].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
}

export async function createQaAccount(
  input: QaAccountCreate,
  createdByUserId: string,
  requestHeaders: Headers,
): Promise<QaAccount> {
  if (input.kind === 'client') {
    const owner = await prisma.qaUserAccount.findFirst({
      where: { userId: input.ownerUserId, kind: 'pro_business' },
    });
    const ownerUser = owner ? await prisma.user.findUnique({ where: { id: owner.userId } }) : null;
    if (
      !owner ||
      !ownerUser ||
      owner.email !== ownerUser.email ||
      !owner.email.endsWith(QA_EMAIL_SUFFIX) ||
      isAdminRole(ownerUser.role)
    ) {
      throw new Error('Choose an existing QA Pro business for this client.');
    }

    const email = generatedQaEmail('client');
    return prisma.$transaction(async (tx) => {
      const client = await tx.savedClient.create({
        data: {
          userId: input.ownerUserId,
          name: `QA client — ${input.name}`,
          company: input.company?.trim() || 'QA sample business',
          email,
        },
      });
      const marker = await tx.qaClientAccount.create({
        data: {
          savedClientId: client.id,
          ownerUserId: input.ownerUserId,
          createdByUserId,
        },
      });
      const ownerUser = await tx.user.findUnique({ where: { id: input.ownerUserId } });
      return {
        id: marker.id,
        savedClientId: client.id,
        ownerUserId: input.ownerUserId,
        ownerName: ownerUser?.name ?? 'QA Pro business',
        kind: 'client',
        name: client.name,
        company: client.company,
        email: client.email,
        createdAt: marker.createdAt.toISOString(),
      };
    });
  }

  const email = generatedQaEmail(input.kind);
  const name = `QA ${input.kind === 'pro_business' ? 'Pro business' : 'free user'} — ${input.name}`;
  const { user } = await withPendingQaUserAccount(
    { email, kind: input.kind, createdByUserId },
    () =>
      auth.api.createUser({
        headers: requestHeaders,
        body: { email, name, role: 'user' },
      }),
  );

  try {
    const marker = await prisma.qaUserAccount.upsert({
      where: { userId: user.id },
      create: { userId: user.id, email, kind: input.kind, createdByUserId },
      update: { email, kind: input.kind, createdByUserId },
    });
    return {
      id: marker.id,
      userId: user.id,
      kind: input.kind,
      name: user.name,
      email: user.email,
      createdAt: marker.createdAt.toISOString(),
    };
  } catch (error) {
    await auth.api.removeUser({
      headers: requestHeaders,
      body: { userId: user.id },
    });
    throw error;
  }
}

export async function cleanupQaAccounts(requestHeaders: Headers) {
  const markers = await prisma.qaUserAccount.findMany();
  const clientMarkers = await prisma.qaClientAccount.findMany();
  const userIds = markers.map((marker) => marker.userId);
  const [users, clients] = await Promise.all([
    userIds.length > 0 ? prisma.user.findMany({ where: { id: { in: userIds } } }) : [],
    clientMarkers.length > 0
      ? prisma.savedClient.findMany({
          where: { id: { in: clientMarkers.map((marker) => marker.savedClientId) } },
        })
      : [],
  ]);
  const userById = new Map(users.map((user) => [user.id, user]));
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const qaBusinessIds = new Set(
    markers.filter((marker) => marker.kind === 'pro_business').map((marker) => marker.userId),
  );

  for (const marker of markers) {
    const user = userById.get(marker.userId);
    if (!user) continue;
    if (
      (marker.kind !== 'free_user' && marker.kind !== 'pro_business') ||
      marker.email !== user.email ||
      !marker.email.endsWith(QA_EMAIL_SUFFIX) ||
      isAdminRole(user.role)
    ) {
      throw new Error('A QA account identity check failed. No QA data was cleaned up.');
    }
  }
  for (const marker of clientMarkers) {
    if (!qaBusinessIds.has(marker.ownerUserId)) {
      throw new Error('A QA client owner check failed. No QA data was cleaned up.');
    }
    const client = clientById.get(marker.savedClientId);
    if (client && client.userId !== marker.ownerUserId) {
      throw new Error('A QA client owner check failed. No QA data was cleaned up.');
    }
  }

  // Use Better Auth's admin API so account removal also clears auth sessions and credentials.
  for (const user of users) {
    await auth.api.removeUser({ headers: requestHeaders, body: { userId: user.id } });
  }

  const savedClientIds = clientMarkers.map((marker) => marker.savedClientId);
  const invoiceOwnerIds = userIds;
  await prisma.$transaction(async (tx) => {
    const [hostedInvoices, schedules] = await Promise.all([
      invoiceOwnerIds.length > 0
        ? tx.hostedInvoice.findMany({
            where: { userId: { in: invoiceOwnerIds } },
            select: { id: true },
          })
        : [],
      invoiceOwnerIds.length > 0
        ? tx.recurringInvoiceSchedule.findMany({
            where: { userId: { in: invoiceOwnerIds } },
            select: { id: true },
          })
        : [],
    ]);
    const invoiceIds = hostedInvoices.map((invoice) => invoice.id);
    const scheduleIds = schedules.map((schedule) => schedule.id);
    if (invoiceIds.length > 0) {
      await tx.invoicePaymentInstructions.deleteMany({ where: { invoiceId: { in: invoiceIds } } });
    }
    if (invoiceIds.length > 0 || scheduleIds.length > 0) {
      await tx.recurringInvoiceDelivery.deleteMany({
        where: {
          OR: [
            ...(invoiceIds.length > 0 ? [{ hostedInvoiceId: { in: invoiceIds } }] : []),
            ...(scheduleIds.length > 0 ? [{ scheduleId: { in: scheduleIds } }] : []),
          ],
        },
      });
    }

    if (invoiceOwnerIds.length > 0) {
      await Promise.all([
        tx.accountMarketingConsent.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.clientPortal.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.estimateDepositReport.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.estimatePayment.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.estimateCreationRequest.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.estimate.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.expense.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.hostedInvoice.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.incomeTaxSettings.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceBrandingSettings.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceDefaults.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceManualReminderDelivery.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceManualReminderState.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceOfflinePayment.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoicePayment.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoicePaymentReport.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoicePaymentSettings.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoicePdfDownload.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoicePdfUsagePeriod.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceReminderDelivery.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.invoiceReminderSettings.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.productEvent.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.recurringInvoiceSchedule.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
        tx.savedClient.deleteMany({
          where: {
            OR: [
              { userId: { in: invoiceOwnerIds } },
              ...(savedClientIds.length > 0 ? [{ id: { in: savedClientIds } }] : []),
            ],
          },
        }),
        tx.savedInvoiceService.deleteMany({ where: { userId: { in: invoiceOwnerIds } } }),
      ]);
    } else if (savedClientIds.length > 0) {
      await tx.savedClient.deleteMany({ where: { id: { in: savedClientIds } } });
    }

    await tx.qaClientAccount.deleteMany();
    await tx.qaUserAccount.deleteMany();
  });

  return { deletedUsers: markers.length, deletedClients: clientMarkers.length };
}
