import { OrderStatus, Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { logAdminActivity } from "@/lib/services/activity.service";

export async function listAdminCustomers(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const search = params.search?.trim();

  const where: Prisma.UserWhereInput = {
    role: UserRole.CUSTOMER,
    ...(params.status === "active"
      ? { isActive: true }
      : params.status === "inactive"
        ? { isActive: false }
        : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        orders: {
          select: {
            total: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            addresses: true,
          },
        },
      },
    }),
  ]);

  const items = users.map((u) => {
    const validOrders = u.orders.filter(
      (o) =>
        o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.RETURNED,
    );
    const totalSpent = validOrders.reduce((sum, o) => sum + Number(o.total), 0);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      totalOrders: u.orders.length,
      totalSpent,
      lastOrderDate: u.orders[0]?.createdAt.toISOString() ?? null,
      addressCount: u._count.addresses,
    };
  });

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminCustomerById(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, role: UserRole.CUSTOMER },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      addresses: {
        orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          fulfillmentStatus: true,
          total: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      },
      wishlist: {
        select: {
          items: {
            select: {
              id: true,
              createdAt: true,
              product: {
                select: { id: true, name: true, slug: true, status: true },
              },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError("NOT_FOUND", "Customer not found", 404);
  }

  const validOrders = user.orders.filter(
    (o) =>
      o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.RETURNED,
  );
  const totalSpent = validOrders.reduce((sum, o) => sum + Number(o.total), 0);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    totalOrders: user.orders.length,
    totalSpent,
    lastOrderDate: user.orders[0]?.createdAt.toISOString() ?? null,
    addresses: user.addresses.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    })),
    orders: user.orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      fulfillmentStatus: o.fulfillmentStatus,
      total: Number(o.total),
      itemCount: o._count.items,
      createdAt: o.createdAt.toISOString(),
    })),
    wishlistItems: (user.wishlist?.items ?? []).map((w) => ({
      id: w.id,
      createdAt: w.createdAt.toISOString(),
      product: w.product,
    })),
  };
}

export async function updateAdminCustomerStatus(
  id: string,
  isActive: boolean,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.user.findFirst({
    where: { id, role: UserRole.CUSTOMER },
    select: { id: true, email: true, isActive: true },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Customer account not found", 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!isActive) {
      await tx.session.deleteMany({ where: { userId: id } });
    }
    return user;
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: isActive ? "CUSTOMER_ACTIVATED" : "CUSTOMER_DEACTIVATED",
    resource: "User",
    resourceId: id,
    metadata: { email: existing.email, isActive },
    ipAddress: actor.ipAddress,
  });

  return {
    ...updated,
    createdAt: updated.createdAt.toISOString(),
  };
}

