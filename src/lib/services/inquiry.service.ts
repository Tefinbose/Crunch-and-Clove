import { InquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { enforcePublicSubmissionRateLimit } from "@/lib/auth/rate-limit";
import { logAdminActivity } from "@/lib/services/activity.service";

export type AdminInquiryDTO = {
  id: string;
  userId: string | null;
  customerName: string | null;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function submitPublicInquiry(
  input: {
    name: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
    website?: string;
  },
  ipAddress: string,
  userId?: string | null,
) {
  // Honeypot anti-spam trap
  if (input.website && input.website.trim().length > 0) {
    throw new AppError("SPAM_DETECTED", "Submission rejected by spam filter.", 400);
  }

  await enforcePublicSubmissionRateLimit("contact", ipAddress, 5, 15 * 60 * 1000);

  const inquiry = await prisma.contactInquiry.create({
    data: {
      userId: userId ?? null,
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      subject: input.subject,
      message: input.message,
      status: InquiryStatus.NEW,
    },
  });

  return {
    id: inquiry.id,
    status: inquiry.status,
    createdAt: inquiry.createdAt.toISOString(),
  };
}

export async function listAdminInquiries(params: {
  status?: InquiryStatus | "ALL";
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));
  const where: Prisma.ContactInquiryWhereInput = {};

  if (params.status && params.status !== "ALL") {
    where.status = params.status;
  }

  const search = params.search?.trim();
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { subject: { contains: search } },
      { message: { contains: search } },
      { phone: { contains: search } },
    ];
  }

  const [total, newCount, inProgressCount, resolvedCount, closedCount, rows] =
    await Promise.all([
      prisma.contactInquiry.count({ where }),
      prisma.contactInquiry.count({ where: { status: InquiryStatus.NEW } }),
      prisma.contactInquiry.count({ where: { status: InquiryStatus.IN_PROGRESS } }),
      prisma.contactInquiry.count({ where: { status: InquiryStatus.RESOLVED } }),
      prisma.contactInquiry.count({ where: { status: InquiryStatus.CLOSED } }),
      prisma.contactInquiry.findMany({
        where,
        include: {
          user: { select: { name: true } },
        },
        orderBy: [{ createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

  return {
    items: rows.map(
      (r): AdminInquiryDTO => ({
        id: r.id,
        userId: r.userId,
        customerName: r.user?.name ?? null,
        name: r.name,
        email: r.email,
        phone: r.phone,
        subject: r.subject,
        message: r.message,
        status: r.status,
        adminNotes: r.adminNotes,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }),
    ),
    summary: {
      NEW: newCount,
      IN_PROGRESS: inProgressCount,
      RESOLVED: resolvedCount,
      CLOSED: closedCount,
      totalAll: newCount + inProgressCount + resolvedCount + closedCount,
    },
    meta: {
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function updateAdminInquiry(
  id: string,
  input: {
    status?: InquiryStatus;
    adminNotes?: string | null;
  },
  adminId: string,
  ipAddress?: string | null,
): Promise<AdminInquiryDTO> {
  const existing = await prisma.contactInquiry.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Contact inquiry not found", 404);
  }

  const updated = await prisma.contactInquiry.update({
    where: { id },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.adminNotes !== undefined ? { adminNotes: input.adminNotes } : {}),
    },
    include: { user: { select: { name: true } } },
  });

  await logAdminActivity({
    adminId,
    action: "UPDATE_INQUIRY",
    resource: "ContactInquiry",
    resourceId: updated.id,
    metadata: { status: updated.status },
    ipAddress,
  });

  return {
    id: updated.id,
    userId: updated.userId,
    customerName: updated.user?.name ?? null,
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    subject: updated.subject,
    message: updated.message,
    status: updated.status,
    adminNotes: updated.adminNotes,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteAdminInquiry(
  id: string,
  adminId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.contactInquiry.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Contact inquiry not found", 404);
  }

  await prisma.contactInquiry.delete({ where: { id } });

  await logAdminActivity({
    adminId,
    action: "DELETE_INQUIRY",
    resource: "ContactInquiry",
    resourceId: id,
    metadata: { email: existing.email, subject: existing.subject },
    ipAddress,
  });

  return { deleted: true, id };
}

