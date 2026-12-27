import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export async function getCustomerProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          addresses: true,
          orders: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("NOT_FOUND", "User not found", 404);
  }
  return user;
}

export async function updateCustomerProfile(
  userId: string,
  input: { name: string; phone?: string | null },
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function changeCustomerPassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true },
  });
  if (!user || !user.password) {
    throw new AppError("BAD_REQUEST", "Password login is not enabled for this account", 400);
  }
  const ok = await verifyPassword(input.currentPassword, user.password);
  if (!ok) {
    throw new AppError("INVALID_PASSWORD", "Current password is incorrect", 400);
  }
  const hashedPassword = await hashPassword(input.newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
}

export async function listCustomerAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });
}

export async function createCustomerAddress(
  userId: string,
  input: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    isDefault: boolean;
  },
) {
  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId } });
    const makeDefault = input.isDefault || existingCount === 0;

    if (makeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        fullName: input.fullName,
        phone: input.phone,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 ?? null,
        landmark: input.landmark ?? null,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country || "India",
        isDefault: makeDefault,
      },
    });
  });
}

export async function updateCustomerAddress(
  userId: string,
  addressId: string,
  input: {
    fullName?: string;
    phone?: string;
    addressLine1?: string;
    addressLine2?: string | null;
    landmark?: string | null;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    isDefault?: boolean;
  },
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new AppError("NOT_FOUND", "Address not found", 404);
    }

    if (input.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id: addressId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.addressLine1 !== undefined
          ? { addressLine1: input.addressLine1 }
          : {}),
        ...(input.addressLine2 !== undefined
          ? { addressLine2: input.addressLine2 }
          : {}),
        ...(input.landmark !== undefined ? { landmark: input.landmark } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.state !== undefined ? { state: input.state } : {}),
        ...(input.postalCode !== undefined
          ? { postalCode: input.postalCode }
          : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
  });
}

export async function deleteCustomerAddress(userId: string, addressId: string) {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new AppError("NOT_FOUND", "Address not found", 404);
    }

    await tx.address.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId },
        orderBy: { updatedAt: "desc" },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }
  });
}

export async function listCustomerOrders(userId: string) {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      fulfillmentStatus: true,
      subtotal: true,
      discountAmount: true,
      shippingAmount: true,
      taxAmount: true,
      total: true,
      trackingNumber: true,
      trackingUrl: true,
      courierName: true,
      createdAt: true,
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { provider: true, status: true },
      },
      items: {
        select: {
          id: true,
          productName: true,
          sku: true,
          weightGrams: true,
          quantity: true,
          unitPrice: true,
          totalPrice: true,
        },
      },
    },
  });

  const cancellable = new Set(["PENDING", "CONFIRMED", "PROCESSING", "PACKED"]);

  return orders.map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    discountAmount: Number(o.discountAmount),
    shippingAmount: Number(o.shippingAmount),
    taxAmount: Number(o.taxAmount),
    total: Number(o.total),
    canCancel: cancellable.has(o.status),
    paymentMethod: o.payments[0]?.provider ?? "COD",
    paymentStatus: o.payments[0]?.status ?? "PENDING",
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
    })),
  }));
}

