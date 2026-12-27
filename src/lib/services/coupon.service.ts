import { CouponType, Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { logAdminActivity } from "@/lib/services/activity.service";

function parseJsonIdArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function serializeCoupon(c: {
  id: string;
  code: string;
  description: string | null;
  type: CouponType;
  value: unknown;
  minOrderAmount: unknown;
  maxDiscount: unknown;
  freeShipping: boolean;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usedCount: number;
  applicableProductIds: string | null;
  applicableCategoryIds: string | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: { redemptions: number };
}) {
  return {
    id: c.id,
    code: c.code,
    description: c.description,
    type: c.type,
    value: Number(c.value),
    minOrderAmount:
      c.minOrderAmount !== null ? Number(c.minOrderAmount) : null,
    maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
    freeShipping: c.freeShipping,
    usageLimit: c.usageLimit,
    perCustomerLimit: c.perCustomerLimit,
    usedCount: c.usedCount,
    redemptionCount: c._count?.redemptions ?? c.usedCount,
    applicableProductIds: parseJsonIdArray(c.applicableProductIds),
    applicableCategoryIds: parseJsonIdArray(c.applicableCategoryIds),
    startsAt: c.startsAt ? c.startsAt.toISOString() : null,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    isActive: c.isActive,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function listAdminCoupons(params?: {
  search?: string;
  status?: "all" | "active" | "inactive" | "expired";
}) {
  const search = params?.search?.trim();
  const coupons = await prisma.coupon.findMany({
    where: search
      ? {
          OR: [
            { code: { contains: search } },
            { description: { contains: search } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { redemptions: true } } },
  });

  const now = new Date();
  const serialized = coupons.map(serializeCoupon).filter((c) => {
    if (params?.status === "active") {
      return c.isActive && (!c.expiresAt || new Date(c.expiresAt) > now);
    }
    if (params?.status === "inactive") return !c.isActive;
    if (params?.status === "expired") {
      return Boolean(c.expiresAt && new Date(c.expiresAt) <= now);
    }
    return true;
  });

  return serialized;
}

export async function createAdminCoupon(
  input: {
    code: string;
    description?: string | null;
    type: CouponType;
    value: number;
    minOrderAmount?: number | null;
    maxDiscount?: number | null;
    freeShipping: boolean;
    usageLimit?: number | null;
    perCustomerLimit?: number | null;
    applicableProductIds?: string[];
    applicableCategoryIds?: string[];
    startsAt?: Date | null;
    expiresAt?: Date | null;
    isActive: boolean;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const created = await prisma.coupon.create({
    data: {
      code: input.code.toUpperCase(),
      description: input.description ?? null,
      type: input.type,
      value: new Prisma.Decimal(input.value),
      minOrderAmount:
        input.minOrderAmount != null
          ? new Prisma.Decimal(input.minOrderAmount)
          : null,
      maxDiscount:
        input.maxDiscount != null
          ? new Prisma.Decimal(input.maxDiscount)
          : null,
      freeShipping: input.freeShipping,
      usageLimit: input.usageLimit ?? null,
      perCustomerLimit: input.perCustomerLimit ?? null,
      applicableProductIds:
        input.applicableProductIds && input.applicableProductIds.length > 0
          ? JSON.stringify(input.applicableProductIds)
          : null,
      applicableCategoryIds:
        input.applicableCategoryIds && input.applicableCategoryIds.length > 0
          ? JSON.stringify(input.applicableCategoryIds)
          : null,
      startsAt: input.startsAt ?? null,
      expiresAt: input.expiresAt ?? null,
      isActive: input.isActive,
    },
    include: { _count: { select: { redemptions: true } } },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "COUPON_CREATED",
    resource: "Coupon",
    resourceId: created.id,
    metadata: { code: created.code, type: created.type, value: Number(created.value) },
    ipAddress: actor.ipAddress,
  });

  return serializeCoupon(created);
}

export async function updateAdminCoupon(
  id: string,
  input: {
    code?: string;
    description?: string | null;
    type?: CouponType;
    value?: number;
    minOrderAmount?: number | null;
    maxDiscount?: number | null;
    freeShipping?: boolean;
    usageLimit?: number | null;
    perCustomerLimit?: number | null;
    applicableProductIds?: string[];
    applicableCategoryIds?: string[];
    startsAt?: Date | null;
    expiresAt?: Date | null;
    isActive?: boolean;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Coupon not found", 404);
  }

  const nextType = input.type ?? existing.type;
  const nextValue = input.value ?? Number(existing.value);
  if (nextType === CouponType.PERCENTAGE && nextValue > 100) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Percentage discount cannot exceed 100%",
      422,
    );
  }

  const nextStarts =
    input.startsAt !== undefined ? input.startsAt : existing.startsAt;
  const nextExpires =
    input.expiresAt !== undefined ? input.expiresAt : existing.expiresAt;
  if (nextStarts && nextExpires && nextExpires <= nextStarts) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Expiry date must be after start date",
      422,
    );
  }

  const updated = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.value !== undefined
        ? { value: new Prisma.Decimal(input.value) }
        : {}),
      ...(input.minOrderAmount !== undefined
        ? {
            minOrderAmount:
              input.minOrderAmount != null
                ? new Prisma.Decimal(input.minOrderAmount)
                : null,
          }
        : {}),
      ...(input.maxDiscount !== undefined
        ? {
            maxDiscount:
              input.maxDiscount != null
                ? new Prisma.Decimal(input.maxDiscount)
                : null,
          }
        : {}),
      ...(input.freeShipping !== undefined
        ? { freeShipping: input.freeShipping }
        : {}),
      ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
      ...(input.perCustomerLimit !== undefined
        ? { perCustomerLimit: input.perCustomerLimit }
        : {}),
      ...(input.applicableProductIds !== undefined
        ? {
            applicableProductIds:
              input.applicableProductIds.length > 0
                ? JSON.stringify(input.applicableProductIds)
                : null,
          }
        : {}),
      ...(input.applicableCategoryIds !== undefined
        ? {
            applicableCategoryIds:
              input.applicableCategoryIds.length > 0
                ? JSON.stringify(input.applicableCategoryIds)
                : null,
          }
        : {}),
      ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { _count: { select: { redemptions: true } } },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "COUPON_UPDATED",
    resource: "Coupon",
    resourceId: updated.id,
    metadata: { code: updated.code, isActive: updated.isActive },
    ipAddress: actor.ipAddress,
  });

  return serializeCoupon(updated);
}

export async function deleteAdminCoupon(
  id: string,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.coupon.findUnique({
    where: { id },
    include: { _count: { select: { redemptions: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Coupon not found", 404);
  }
  if (existing._count.redemptions > 0 || existing.usedCount > 0) {
    throw new AppError(
      "COUPON_IN_USE",
      "Cannot delete a coupon that has already been redeemed. Deactivate it instead.",
      409,
    );
  }

  await prisma.coupon.delete({ where: { id } });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "COUPON_DELETED",
    resource: "Coupon",
    resourceId: id,
    metadata: { code: existing.code },
    ipAddress: actor.ipAddress,
  });
}

/**
 * Validates a coupon code exclusively on the server using live database prices.
 * Does NOT create CouponRedemption or increment usedCount (reserved for Phase 4 checkout).
 */
export async function validateCouponOnServer(params: {
  code: string;
  userId?: string | null;
  guestItems?: { variantId?: string; sku?: string; quantity: number }[];
}) {
  const normalizedCode = params.code.trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizedCode },
  });

  if (!coupon || !coupon.isActive) {
    throw new AppError(
      "INVALID_COUPON",
      "Coupon code is invalid or inactive",
      422,
    );
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    throw new AppError(
      "COUPON_NOT_STARTED",
      "This coupon is not active yet",
      422,
    );
  }
  if (coupon.expiresAt && coupon.expiresAt <= now) {
    throw new AppError("COUPON_EXPIRED", "This coupon has expired", 422);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError(
      "COUPON_USAGE_LIMIT_REACHED",
      "This coupon has reached its maximum usage limit",
      422,
    );
  }

  if (params.userId && coupon.perCustomerLimit !== null) {
    const userRedemptions = await prisma.couponRedemption.count({
      where: { couponId: coupon.id, userId: params.userId },
    });
    if (userRedemptions >= coupon.perCustomerLimit) {
      throw new AppError(
        "COUPON_CUSTOMER_LIMIT_REACHED",
        "You have already used this coupon the maximum number of times",
        422,
      );
    }
  }

  // Resolve cart line items authoritatively from TiDB
  let evaluatedLines: {
    productId: string;
    categoryId: string;
    lineSubtotal: number;
  }[] = [];

  if (params.userId) {
    const cart = await prisma.cart.findFirst({
      where: { userId: params.userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    id: true,
                    status: true,
                    categoryId: true,
                    category: { select: { isActive: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    for (const item of cart?.items ?? []) {
      const v = item.variant;
      if (
        v.product.status === ProductStatus.ACTIVE &&
        v.product.category.isActive &&
        v.isActive &&
        v.price !== null &&
        Number(v.price) > 0 &&
        v.stock > 0
      ) {
        evaluatedLines.push({
          productId: v.product.id,
          categoryId: v.product.categoryId,
          lineSubtotal: Number(v.price) * Math.min(item.quantity, v.stock),
        });
      }
    }
  } else if (params.guestItems && params.guestItems.length > 0) {
    const skus = params.guestItems
      .map((i) => i.sku)
      .filter((s): s is string => Boolean(s));
    const variantIds = params.guestItems
      .map((i) => i.variantId)
      .filter((s): s is string => Boolean(s));

    const variants = await prisma.productVariant.findMany({
      where: {
        OR: [
          ...(variantIds.length ? [{ id: { in: variantIds } }] : []),
          ...(skus.length ? [{ sku: { in: skus } }] : []),
        ],
      },
      include: {
        product: {
          select: {
            id: true,
            status: true,
            categoryId: true,
            category: { select: { isActive: true } },
          },
        },
      },
    });

    const byId = new Map(variants.map((v) => [v.id, v]));
    const bySku = new Map(variants.map((v) => [v.sku, v]));

    evaluatedLines = [];
    for (const line of params.guestItems) {
      const v =
        (line.variantId ? byId.get(line.variantId) : undefined) ??
        (line.sku ? bySku.get(line.sku) : undefined);
      if (
        v &&
        v.product.status === ProductStatus.ACTIVE &&
        v.product.category.isActive &&
        v.isActive &&
        v.price !== null &&
        Number(v.price) > 0 &&
        v.stock > 0
      ) {
        evaluatedLines.push({
          productId: v.product.id,
          categoryId: v.product.categoryId,
          lineSubtotal: Number(v.price) * Math.min(line.quantity, v.stock),
        });
      }
    }
  }

  const cartSubtotal = evaluatedLines.reduce(
    (sum, line) => sum + line.lineSubtotal,
    0,
  );
  if (cartSubtotal <= 0) {
    throw new AppError(
      "EMPTY_CART",
      "Add eligible purchasable items to your bag before applying a coupon",
      422,
    );
  }

  const allowedProducts = parseJsonIdArray(coupon.applicableProductIds);
  const allowedCategories = parseJsonIdArray(coupon.applicableCategoryIds);
  const hasScopeRestriction =
    allowedProducts.length > 0 || allowedCategories.length > 0;

  const eligibleLines = hasScopeRestriction
    ? evaluatedLines.filter(
        (line) =>
          allowedProducts.includes(line.productId) ||
          allowedCategories.includes(line.categoryId),
      )
    : evaluatedLines;

  const eligibleSubtotal = eligibleLines.reduce(
    (sum, line) => sum + line.lineSubtotal,
    0,
  );

  if (eligibleSubtotal <= 0) {
    throw new AppError(
      "COUPON_NOT_APPLICABLE",
      "This coupon is not applicable to the items currently in your bag",
      422,
    );
  }

  const minOrder =
    coupon.minOrderAmount !== null ? Number(coupon.minOrderAmount) : null;
  if (minOrder !== null && cartSubtotal < minOrder) {
    throw new AppError(
      "COUPON_MIN_ORDER_NOT_MET",
      `Minimum order value of ₹${minOrder} is required for coupon ${coupon.code}`,
      422,
    );
  }

  let discountAmount = 0;
  const rawValue = Number(coupon.value);
  if (coupon.type === CouponType.PERCENTAGE) {
    discountAmount = Number(((eligibleSubtotal * rawValue) / 100).toFixed(2));
    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
    }
  } else {
    discountAmount = Math.min(rawValue, eligibleSubtotal);
  }

  discountAmount = Math.max(
    0,
    Math.min(Number(discountAmount.toFixed(2)), cartSubtotal),
  );

  return {
    coupon: {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      type: coupon.type,
      value: rawValue,
      freeShipping: coupon.freeShipping,
    },
    cartSubtotal,
    eligibleSubtotal,
    discountAmount,
    estimatedTotalAfterDiscount: Number(
      Math.max(0, cartSubtotal - discountAmount).toFixed(2),
    ),
  };
}

