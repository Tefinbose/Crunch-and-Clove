import { InventoryMovementType, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import { logAdminActivity } from "@/lib/services/activity.service";

export async function listAdminInventory(params: {
  page?: number;
  limit?: number;
  search?: string;
  stockStatus?: "all" | "healthy" | "low" | "out";
  categoryId?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const search = params.search?.trim();

  const variants = await prisma.productVariant.findMany({
    where: {
      ...(params.categoryId
        ? { product: { categoryId: params.categoryId } }
        : {}),
      ...(search
        ? {
            OR: [
              { sku: { contains: search } },
              { product: { name: { contains: search } } },
              { product: { slug: { contains: search } } },
            ],
          }
        : {}),
    },
    orderBy: [{ stock: "asc" }, { updatedAt: "desc" }],
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          category: { select: { id: true, name: true } },
        },
      },
    },
  });

  const filtered = variants.filter((v) => {
    if (params.stockStatus === "out") return v.stock <= 0;
    if (params.stockStatus === "low")
      return v.stock > 0 && v.stock <= v.lowStockLimit;
    if (params.stockStatus === "healthy") return v.stock > v.lowStockLimit;
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paged = filtered.slice((page - 1) * limit, page * limit);

  const summary = {
    totalVariants: variants.length,
    outOfStockCount: variants.filter((v) => v.stock <= 0).length,
    lowStockCount: variants.filter(
      (v) => v.stock > 0 && v.stock <= v.lowStockLimit,
    ).length,
    healthyCount: variants.filter((v) => v.stock > v.lowStockLimit).length,
    totalUnits: variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0),
  };

  return {
    items: paged.map((v) => ({
      id: v.id,
      productId: v.productId,
      sku: v.sku,
      weightGrams: v.weightGrams,
      price: v.price !== null ? Number(v.price) : null,
      stock: v.stock,
      lowStockLimit: v.lowStockLimit,
      isActive: v.isActive,
      stockState:
        v.stock <= 0
          ? ("OUT" as const)
          : v.stock <= v.lowStockLimit
            ? ("LOW" as const)
            : ("HEALTHY" as const),
      product: {
        id: v.product.id,
        name: v.product.name,
        slug: v.product.slug,
        status: v.product.status as ProductStatus,
        category: v.product.category,
      },
      updatedAt: v.updatedAt.toISOString(),
    })),
    summary,
    meta: { page, limit, total, totalPages },
  };
}

export async function listInventoryMovements(params: {
  page?: number;
  limit?: number;
  variantId?: string;
  type?: InventoryMovementType | "";
  search?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const search = params.search?.trim();

  const where = {
    ...(params.variantId ? { variantId: params.variantId } : {}),
    ...(params.type ? { type: params.type } : {}),
    ...(search
      ? {
          OR: [
            { note: { contains: search } },
            { variant: { sku: { contains: search } } },
            { variant: { product: { name: { contains: search } } } },
          ],
        }
      : {}),
  };

  const [total, movements] = await Promise.all([
    prisma.inventoryMovement.count({ where }),
    prisma.inventoryMovement.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        variant: {
          select: {
            id: true,
            sku: true,
            weightGrams: true,
            product: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    }),
  ]);

  return {
    items: movements.map((m) => ({
      id: m.id,
      variantId: m.variantId,
      type: m.type,
      quantity: m.quantity,
      previousStock: m.previousStock,
      newStock: m.newStock,
      note: m.note,
      createdById: m.createdById,
      createdAt: m.createdAt.toISOString(),
      variant: m.variant,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function adjustVariantStock(
  input: {
    variantId: string;
    type:
      | typeof InventoryMovementType.STOCK_IN
      | typeof InventoryMovementType.STOCK_OUT
      | typeof InventoryMovementType.ADJUSTMENT;
    quantity: number;
    note: string;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const result = await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.findUnique({
      where: { id: input.variantId },
      include: {
        product: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!variant) {
      throw new AppError("NOT_FOUND", "Product variant not found", 404);
    }

    const previousStock = variant.stock;
    let newStock = previousStock;
    let movementQuantity = input.quantity;

    if (input.type === InventoryMovementType.STOCK_IN) {
      newStock = previousStock + input.quantity;
      movementQuantity = input.quantity;
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: { increment: input.quantity } },
      });
    } else if (input.type === InventoryMovementType.STOCK_OUT) {
      if (previousStock < input.quantity) {
        throw new AppError(
          "INSUFFICIENT_STOCK",
          `Cannot deduct ${input.quantity} unit(s): only ${previousStock} in stock.`,
          422,
        );
      }
      // Atomic guard prevents race conditions driving stock negative
      const updated = await tx.productVariant.updateMany({
        where: { id: variant.id, stock: { gte: input.quantity } },
        data: { stock: { decrement: input.quantity } },
      });
      if (updated.count !== 1) {
        throw new AppError(
          "CONCURRENT_STOCK_CONFLICT",
          "Stock changed concurrently. Please refresh and try again.",
          409,
        );
      }
      newStock = previousStock - input.quantity;
      movementQuantity = input.quantity;
    } else {
      // ADJUSTMENT sets exact stock count (>= 0) using compare-and-set
      newStock = input.quantity;
      movementQuantity = Math.abs(newStock - previousStock);
      const updated = await tx.productVariant.updateMany({
        where: { id: variant.id, stock: previousStock },
        data: { stock: newStock },
      });
      if (updated.count !== 1) {
        throw new AppError(
          "CONCURRENT_STOCK_CONFLICT",
          "Stock changed concurrently. Please refresh and try again.",
          409,
        );
      }
    }

    const movement = await tx.inventoryMovement.create({
      data: {
        variantId: variant.id,
        type: input.type,
        quantity: movementQuantity,
        previousStock,
        newStock,
        note: input.note,
        createdById: actor.adminId,
      },
    });

    return {
      variant,
      movement,
      previousStock,
      newStock,
    };
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "INVENTORY_ADJUSTED",
    resource: "ProductVariant",
    resourceId: result.variant.id,
    metadata: {
      sku: result.variant.sku,
      type: input.type,
      previousStock: result.previousStock,
      newStock: result.newStock,
      note: input.note,
    },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(result.variant.product.slug);

  return {
    variantId: result.variant.id,
    sku: result.variant.sku,
    previousStock: result.previousStock,
    newStock: result.newStock,
    movementId: result.movement.id,
  };
}

