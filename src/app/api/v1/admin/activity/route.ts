import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(searchParams.get("limit") ?? 20) || 20),
    );
    const resource = searchParams.get("resource")?.trim() || undefined;
    const action = searchParams.get("action")?.trim() || undefined;
    const q = searchParams.get("q")?.trim() || undefined;
    const startRaw = searchParams.get("start")?.trim();
    const endRaw = searchParams.get("end")?.trim();

    const where: Prisma.AdminActivityLogWhereInput = {};
    if (resource) where.resource = resource;
    if (action) where.action = action;

    if (startRaw || endRaw) {
      const createdAt: Prisma.DateTimeFilter = {};
      if (startRaw) {
        const d = new Date(startRaw);
        if (!Number.isNaN(d.getTime())) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(startRaw)) d.setHours(0, 0, 0, 0);
          createdAt.gte = d;
        }
      }
      if (endRaw) {
        const d = new Date(endRaw);
        if (!Number.isNaN(d.getTime())) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(endRaw)) d.setHours(23, 59, 59, 999);
          createdAt.lte = d;
        }
      }
      if (createdAt.gte || createdAt.lte) {
        where.createdAt = createdAt;
      }
    }

    if (q) {
      where.OR = [
        { action: { contains: q } },
        { resource: { contains: q } },
        { resourceId: { contains: q } },
        { metadata: { contains: q } },
        { ipAddress: { contains: q } },
        { admin: { name: { contains: q } } },
        { admin: { email: { contains: q } } },
      ];
    }

    const [items, total, distinctResources, distinctActions] = await Promise.all([
      prisma.adminActivityLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          action: true,
          resource: true,
          resourceId: true,
          metadata: true,
          ipAddress: true,
          createdAt: true,
          admin: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.adminActivityLog.count({ where }),
      prisma.adminActivityLog.findMany({
        distinct: ["resource"],
        select: { resource: true },
        orderBy: { resource: "asc" },
      }),
      prisma.adminActivityLog.findMany({
        distinct: ["action"],
        select: { action: true },
        orderBy: { action: "asc" },
      }),
    ]);

    return apiSuccess(
      {
        items,
        filters: {
          resources: distinctResources.map((r) => r.resource),
          actions: distinctActions.map((a) => a.action),
        },
      },
      "Admin activity log retrieved",
      200,
      {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
