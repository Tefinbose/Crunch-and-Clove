import { NewsletterStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { enforcePublicSubmissionRateLimit } from "@/lib/auth/rate-limit";
import { logAdminActivity } from "@/lib/services/activity.service";

export type AdminNewsletterSubscriberDTO = {
  id: string;
  email: string;
  status: NewsletterStatus;
  consentedAt: string;
  subscribedAt: string;
  unsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function subscribeNewsletter(
  input: { email: string; company?: string },
  ipAddress: string,
) {
  if (input.company && input.company.trim().length > 0) {
    throw new AppError("SPAM_DETECTED", "Subscription rejected by spam filter.", 400);
  }

  await enforcePublicSubmissionRateLimit("newsletter", ipAddress, 8, 15 * 60 * 1000);

  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.newsletterSubscriber.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    if (existing.status === NewsletterStatus.SUBSCRIBED) {
      return {
        id: existing.id,
        email: existing.email,
        status: existing.status,
        alreadySubscribed: true,
      };
    }

    const reactivated = await prisma.newsletterSubscriber.update({
      where: { id: existing.id },
      data: {
        status: NewsletterStatus.SUBSCRIBED,
        consentedAt: new Date(),
        subscribedAt: new Date(),
        unsubscribedAt: null,
      },
    });

    return {
      id: reactivated.id,
      email: reactivated.email,
      status: reactivated.status,
      alreadySubscribed: false,
    };
  }

  const created = await prisma.newsletterSubscriber.create({
    data: {
      email: normalizedEmail,
      status: NewsletterStatus.SUBSCRIBED,
      consentedAt: new Date(),
      subscribedAt: new Date(),
    },
  });

  return {
    id: created.id,
    email: created.email,
    status: created.status,
    alreadySubscribed: false,
  };
}

export async function unsubscribeNewsletter(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.newsletterSubscriber.findUnique({
    where: { email: normalizedEmail },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Email address was not found in our subscriber list.", 404);
  }

  const updated = await prisma.newsletterSubscriber.update({
    where: { id: existing.id },
    data: {
      status: NewsletterStatus.UNSUBSCRIBED,
      unsubscribedAt: existing.unsubscribedAt ?? new Date(),
    },
  });

  return {
    id: updated.id,
    email: updated.email,
    status: updated.status,
  };
}

function buildNewsletterWhere(params: {
  status?: NewsletterStatus | "ALL";
  search?: string;
}): Prisma.NewsletterSubscriberWhereInput {
  const where: Prisma.NewsletterSubscriberWhereInput = {};
  if (params.status && params.status !== "ALL") {
    where.status = params.status;
  }
  const search = params.search?.trim();
  if (search) {
    where.email = { contains: search };
  }
  return where;
}

export async function listAdminSubscribers(params: {
  status?: NewsletterStatus | "ALL";
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const where = buildNewsletterWhere(params);

  const [total, subscribedCount, unsubscribedCount, rows] = await Promise.all([
    prisma.newsletterSubscriber.count({ where }),
    prisma.newsletterSubscriber.count({
      where: { status: NewsletterStatus.SUBSCRIBED },
    }),
    prisma.newsletterSubscriber.count({
      where: { status: NewsletterStatus.UNSUBSCRIBED },
    }),
    prisma.newsletterSubscriber.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(
      (r): AdminNewsletterSubscriberDTO => ({
        id: r.id,
        email: r.email,
        status: r.status,
        consentedAt: r.consentedAt.toISOString(),
        subscribedAt: r.subscribedAt.toISOString(),
        unsubscribedAt: r.unsubscribedAt ? r.unsubscribedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }),
    ),
    summary: {
      totalAll: subscribedCount + unsubscribedCount,
      subscribedCount,
      unsubscribedCount,
    },
    meta: {
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function updateAdminSubscriberStatus(
  id: string,
  status: NewsletterStatus,
  adminId: string,
  ipAddress?: string | null,
): Promise<AdminNewsletterSubscriberDTO> {
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Subscriber not found", 404);
  }

  const updated = await prisma.newsletterSubscriber.update({
    where: { id },
    data: {
      status,
      ...(status === NewsletterStatus.UNSUBSCRIBED
        ? { unsubscribedAt: new Date() }
        : { unsubscribedAt: null, subscribedAt: new Date() }),
    },
  });

  await logAdminActivity({
    adminId,
    action: "UPDATE_NEWSLETTER_SUBSCRIBER",
    resource: "NewsletterSubscriber",
    resourceId: updated.id,
    metadata: { email: updated.email, status: updated.status },
    ipAddress,
  });

  return {
    id: updated.id,
    email: updated.email,
    status: updated.status,
    consentedAt: updated.consentedAt.toISOString(),
    subscribedAt: updated.subscribedAt.toISOString(),
    unsubscribedAt: updated.unsubscribedAt
      ? updated.unsubscribedAt.toISOString()
      : null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteAdminSubscriber(
  id: string,
  adminId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Subscriber not found", 404);
  }

  await prisma.newsletterSubscriber.delete({ where: { id } });

  await logAdminActivity({
    adminId,
    action: "DELETE_NEWSLETTER_SUBSCRIBER",
    resource: "NewsletterSubscriber",
    resourceId: id,
    metadata: { email: existing.email },
    ipAddress,
  });

  return { deleted: true, id };
}

function escapeCsvCell(value: string): string {
  // Neutralize formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportSubscribersCsv(params: {
  status?: NewsletterStatus | "ALL";
  search?: string;
}) {
  const where = buildNewsletterWhere(params);
  const rows = await prisma.newsletterSubscriber.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
  });

  const headers = [
    "ID",
    "Email",
    "Status",
    "Subscribed At",
    "Consented At",
    "Unsubscribed At",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.id),
        escapeCsvCell(r.email),
        escapeCsvCell(r.status),
        escapeCsvCell(r.subscribedAt.toISOString()),
        escapeCsvCell(r.consentedAt.toISOString()),
        escapeCsvCell(r.unsubscribedAt ? r.unsubscribedAt.toISOString() : ""),
      ].join(","),
    ),
  ];

  return lines.join("\r\n");
}

