import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85";

export type HydratedCartItemDTO = {
  id: string;
  variantId: string;
  productId: string;
  slug: string;
  sku: string;
  name: string;
  weightLabel: string;
  weightGrams: number;
  image: string;
  price: number | null;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
  isAvailable: boolean;
  unavailableReason: string | null;
  lineTotal: number;
};

export type CartPayloadDTO = {
  items: HydratedCartItemDTO[];
  count: number;
  subtotal: number;
  hasUnavailable: boolean;
  warnings: string[];
};

const variantInclude = {
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      category: { select: { id: true, isActive: true } },
      images: {
        orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
        take: 1,
      },
    },
  },
};

function evaluateVariantAvailability(v: {
  isActive: boolean;
  price: unknown;
  stock: number;
  product: {
    status: ProductStatus;
    category: { isActive: boolean };
  };
}): { available: boolean; reason: string | null; price: number | null } {
  const price = v.price !== null && v.price !== undefined ? Number(v.price) : null;
  if (v.product.status !== ProductStatus.ACTIVE || !v.product.category.isActive) {
    return {
      available: false,
      reason: "Product is no longer available for purchase",
      price,
    };
  }
  if (!v.isActive) {
    return {
      available: false,
      reason: "Selected pack size is currently unavailable",
      price,
    };
  }
  if (price === null || price <= 0) {
    return {
      available: false,
      reason: "Product pricing is not configured",
      price: null,
    };
  }
  if (v.stock <= 0) {
    return {
      available: false,
      reason: "Out of stock",
      price,
    };
  }
  return { available: true, reason: null, price };
}

export async function getOrCreateUserCart(userId: string) {
  const existing = await prisma.cart.findFirst({
    where: { userId },
    select: { id: true },
  });
  if (existing) return existing;
  return prisma.cart.create({
    data: { userId },
    select: { id: true },
  });
}

export async function getSerializedUserCart(
  userId: string,
  extraWarnings: string[] = [],
): Promise<CartPayloadDTO> {
  const cart = await prisma.cart.findFirst({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          variant: {
            include: variantInclude,
          },
        },
      },
    },
  });

  if (!cart) {
    return {
      items: [],
      count: 0,
      subtotal: 0,
      hasUnavailable: false,
      warnings: extraWarnings,
    };
  }

  const warnings: string[] = [...extraWarnings];
  const items: HydratedCartItemDTO[] = [];

  for (const row of cart.items) {
    const v = row.variant;
    const status = evaluateVariantAvailability(v);
    let reason = status.reason;
    if (status.available && row.quantity > v.stock) {
      reason = `Only ${v.stock} unit(s) currently in stock`;
      warnings.push(`${v.product.name} (${v.weightGrams} g): ${reason}.`);
    } else if (!status.available && reason) {
      warnings.push(`${v.product.name} (${v.weightGrams} g): ${reason}.`);
    }

    const unitPrice = status.price;
    const lineTotal =
      status.available && unitPrice !== null ? unitPrice * row.quantity : 0;

    items.push({
      id: row.id,
      variantId: v.id,
      productId: v.product.id,
      slug: v.product.slug,
      sku: v.sku,
      name: v.product.name,
      weightLabel: `${v.weightGrams} g`,
      weightGrams: v.weightGrams,
      image: v.product.images[0]?.url ?? FALLBACK_IMAGE,
      price: unitPrice,
      compareAtPrice:
        v.compareAtPrice !== null ? Number(v.compareAtPrice) : null,
      quantity: row.quantity,
      stock: v.stock,
      isAvailable: status.available && row.quantity <= v.stock,
      unavailableReason: reason,
      lineTotal,
    });
  }

  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const hasUnavailable = items.some((item) => !item.isAvailable);

  return {
    items,
    count,
    subtotal,
    hasUnavailable,
    warnings,
  };
}

export async function validateGuestCartItems(
  guestItems: { variantId?: string; sku?: string; quantity: number }[],
): Promise<CartPayloadDTO> {
  if (guestItems.length === 0) {
    return { items: [], count: 0, subtotal: 0, hasUnavailable: false, warnings: [] };
  }

  const skus = guestItems
    .map((i) => i.sku)
    .filter((s): s is string => Boolean(s));
  const variantIds = guestItems
    .map((i) => i.variantId)
    .filter((s): s is string => Boolean(s));

  const variants = await prisma.productVariant.findMany({
    where: {
      OR: [
        ...(variantIds.length ? [{ id: { in: variantIds } }] : []),
        ...(skus.length ? [{ sku: { in: skus } }] : []),
      ],
    },
    include: variantInclude,
  });

  const byId = new Map(variants.map((v) => [v.id, v]));
  const bySku = new Map(variants.map((v) => [v.sku, v]));

  const warnings: string[] = [];
  const items: HydratedCartItemDTO[] = [];

  for (const input of guestItems) {
    const v =
      (input.variantId ? byId.get(input.variantId) : undefined) ??
      (input.sku ? bySku.get(input.sku) : undefined);

    if (!v) {
      warnings.push(
        `Item ${input.sku ?? input.variantId ?? ""} is no longer in our catalog.`,
      );
      continue;
    }

    const status = evaluateVariantAvailability(v);
    let reason = status.reason;
    if (status.available && input.quantity > v.stock) {
      reason = `Only ${v.stock} unit(s) currently in stock`;
      warnings.push(`${v.product.name} (${v.weightGrams} g): ${reason}.`);
    } else if (!status.available && reason) {
      warnings.push(`${v.product.name} (${v.weightGrams} g): ${reason}.`);
    }

    const unitPrice = status.price;
    const lineTotal =
      status.available && unitPrice !== null ? unitPrice * input.quantity : 0;

    items.push({
      id: v.id,
      variantId: v.id,
      productId: v.product.id,
      slug: v.product.slug,
      sku: v.sku,
      name: v.product.name,
      weightLabel: `${v.weightGrams} g`,
      weightGrams: v.weightGrams,
      image: v.product.images[0]?.url ?? FALLBACK_IMAGE,
      price: unitPrice,
      compareAtPrice:
        v.compareAtPrice !== null ? Number(v.compareAtPrice) : null,
      quantity: input.quantity,
      stock: v.stock,
      isAvailable: status.available && input.quantity <= v.stock,
      unavailableReason: reason,
      lineTotal,
    });
  }

  return {
    items,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
    hasUnavailable: items.some((i) => !i.isAvailable),
    warnings,
  };
}

export async function addCartItemForUser(
  userId: string,
  input: { variantId?: string; sku?: string; quantity: number },
): Promise<CartPayloadDTO> {
  await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.findFirst({
      where: input.variantId ? { id: input.variantId } : { sku: input.sku },
      include: variantInclude,
    });

    if (!variant) {
      throw new AppError("NOT_FOUND", "Product variant not found", 404);
    }

    const availability = evaluateVariantAvailability(variant);
    if (!availability.available) {
      throw new AppError(
        "VARIANT_UNAVAILABLE",
        availability.reason ?? "This product variant is unavailable",
        422,
      );
    }

    let cart = await tx.cart.findFirst({ where: { userId } });
    if (!cart) {
      cart = await tx.cart.create({ data: { userId } });
    }

    const existingItem = await tx.cartItem.findUnique({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: variant.id },
      },
    });

    const targetQty = (existingItem?.quantity ?? 0) + input.quantity;
    if (targetQty > variant.stock) {
      throw new AppError(
        "INSUFFICIENT_STOCK",
        `Only ${variant.stock} unit(s) available in stock for ${variant.product.name} (${variant.weightGrams} g).`,
        422,
      );
    }

    await tx.cartItem.upsert({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: variant.id },
      },
      create: {
        cartId: cart.id,
        variantId: variant.id,
        quantity: input.quantity,
      },
      update: {
        quantity: targetQty,
      },
    });
  });

  return getSerializedUserCart(userId);
}

export async function updateCartItemQuantityForUser(
  userId: string,
  itemId: string,
  quantity: number,
): Promise<CartPayloadDTO> {
  await prisma.$transaction(async (tx) => {
    const item = await tx.cartItem.findFirst({
      where: {
        OR: [{ id: itemId }, { variantId: itemId }],
        cart: { userId },
      },
      include: {
        variant: { include: variantInclude },
      },
    });

    if (!item) {
      throw new AppError("NOT_FOUND", "Cart item not found", 404);
    }

    if (quantity <= 0) {
      await tx.cartItem.delete({ where: { id: item.id } });
      return;
    }

    const availability = evaluateVariantAvailability(item.variant);
    if (!availability.available) {
      throw new AppError(
        "VARIANT_UNAVAILABLE",
        availability.reason ?? "This product variant is unavailable",
        422,
      );
    }

    if (quantity > item.variant.stock) {
      throw new AppError(
        "INSUFFICIENT_STOCK",
        `Only ${item.variant.stock} unit(s) available in stock.`,
        422,
      );
    }

    await tx.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });
  });

  return getSerializedUserCart(userId);
}

export async function removeCartItemForUser(
  userId: string,
  itemId: string,
): Promise<CartPayloadDTO> {
  const item = await prisma.cartItem.findFirst({
    where: {
      OR: [{ id: itemId }, { variantId: itemId }],
      cart: { userId },
    },
    select: { id: true },
  });

  if (!item) {
    throw new AppError("NOT_FOUND", "Cart item not found", 404);
  }

  await prisma.cartItem.delete({ where: { id: item.id } });
  return getSerializedUserCart(userId);
}

export async function clearCartForUser(userId: string): Promise<CartPayloadDTO> {
  const cart = await prisma.cart.findFirst({
    where: { userId },
    select: { id: true },
  });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  return getSerializedUserCart(userId);
}

export async function mergeGuestCartForUser(
  userId: string,
  guestItems: { variantId?: string; sku?: string; quantity: number }[],
): Promise<CartPayloadDTO> {
  const mergeWarnings: string[] = [];

  if (guestItems.length > 0) {
    await prisma.$transaction(async (tx) => {
      let cart = await tx.cart.findFirst({ where: { userId } });
      if (!cart) {
        cart = await tx.cart.create({ data: { userId } });
      }

      // Deduplicate guest items cleanly before database merge
      const deduped = new Map<
        string,
        { variantId?: string; sku?: string; quantity: number }
      >();
      for (const raw of guestItems) {
        const key = raw.variantId
          ? `id:${raw.variantId}`
          : `sku:${raw.sku ?? ""}`;
        const existing = deduped.get(key);
        if (existing) {
          existing.quantity += raw.quantity;
        } else {
          deduped.set(key, { ...raw });
        }
      }

      for (const entry of deduped.values()) {
        const variant = await tx.productVariant.findFirst({
          where: entry.variantId
            ? { id: entry.variantId }
            : { sku: entry.sku },
          include: variantInclude,
        });

        if (!variant) {
          mergeWarnings.push(
            `Removed unavailable item (${entry.sku ?? "unknown"}) during cart merge.`,
          );
          continue;
        }

        const availability = evaluateVariantAvailability(variant);
        if (!availability.available) {
          mergeWarnings.push(
            `${variant.product.name} (${variant.weightGrams} g) could not be merged: ${availability.reason}.`,
          );
          continue;
        }

        const currentRow = await tx.cartItem.findUnique({
          where: {
            cartId_variantId: { cartId: cart.id, variantId: variant.id },
          },
        });

        const desiredQty = (currentRow?.quantity ?? 0) + entry.quantity;
        const clampedQty = Math.min(desiredQty, variant.stock);
        if (clampedQty < desiredQty) {
          mergeWarnings.push(
            `Adjusted quantity of ${variant.product.name} (${variant.weightGrams} g) to available stock (${variant.stock}).`,
          );
        }

        await tx.cartItem.upsert({
          where: {
            cartId_variantId: { cartId: cart.id, variantId: variant.id },
          },
          create: {
            cartId: cart.id,
            variantId: variant.id,
            quantity: clampedQty,
          },
          update: {
            quantity: clampedQty,
          },
        });
      }
    });
  }

  return getSerializedUserCart(userId, mergeWarnings);
}

