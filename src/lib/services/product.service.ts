import { InventoryMovementType, Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import { logAdminActivity } from "@/lib/services/activity.service";
import { validateImageUrl } from "@/lib/storage/cloudinary";

export function evaluatePublishReadiness(product: {
  name: string;
  slug: string;
  description: string;
  category: { isActive: boolean } | null;
  images: { id: string }[];
  variants: { isActive: boolean; price: unknown }[];
}): { canPublish: boolean; issues: string[] } {
  const issues: string[] = [];

  if (!product.name || product.name.trim().length < 2) {
    issues.push("Product name is required.");
  }
  if (!product.slug || product.slug.trim().length < 2) {
    issues.push("Product slug is required.");
  }
  if (!product.description || product.description.trim().length < 10) {
    issues.push("Detailed product description (at least 10 characters) is required.");
  }
  if (!product.category) {
    issues.push("A category must be assigned.");
  } else if (!product.category.isActive) {
    issues.push("Assigned category must be active before publishing.");
  }
  if (product.images.length === 0) {
    issues.push("At least one product image is required before publishing.");
  }

  const validPricedVariants = product.variants.filter(
    (v) => v.isActive && v.price !== null && Number(v.price) > 0,
  );
  if (validPricedVariants.length === 0) {
    issues.push(
      "At least one active pack variant with a valid price greater than ₹0 is required before publishing.",
    );
  }

  return {
    canPublish: issues.length === 0,
    issues,
  };
}

function serializeAdminProduct(
  p: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    description: string;
    ingredients: string | null;
    nutritionInfo: string | null;
    allergenInfo: string | null;
    storageInfo: string | null;
    shelfLife: string | null;
    originCountry: string | null;
    spiceLevel: number;
    accentColor: string | null;
    status: ProductStatus;
    isFeatured: boolean;
    isBestSeller: boolean;
    isNewArrival: boolean;
    metaTitle: string | null;
    metaDescription: string | null;
    categoryId: string;
    createdAt: Date;
    updatedAt: Date;
    category: { id: string; name: string; slug: string; isActive: boolean };
    images: {
      id: string;
      url: string;
      alt: string | null;
      sortOrder: number;
      isPrimary: boolean;
    }[];
    variants: {
      id: string;
      sku: string;
      weightGrams: number;
      price: unknown;
      compareAtPrice: unknown;
      stock: number;
      lowStockLimit: number;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }[];
  },
) {
  const images = [...p.images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  const variants = [...p.variants]
    .sort((a, b) => a.weightGrams - b.weightGrams)
    .map((v) => ({
      id: v.id,
      sku: v.sku,
      weightGrams: v.weightGrams,
      price: v.price !== null ? Number(v.price) : null,
      compareAtPrice: v.compareAtPrice !== null ? Number(v.compareAtPrice) : null,
      stock: v.stock,
      lowStockLimit: v.lowStockLimit,
      isActive: v.isActive,
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
    }));

  const priced = variants
    .filter((v) => v.isActive && v.price !== null && v.price > 0)
    .map((v) => v.price as number);
  const startingPrice = priced.length > 0 ? Math.min(...priced) : null;
  const totalStock = variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
  const readiness = evaluatePublishReadiness({
    name: p.name,
    slug: p.slug,
    description: p.description,
    category: p.category,
    images,
    variants,
  });

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    ingredients: p.ingredients,
    nutritionInfo: p.nutritionInfo,
    allergenInfo: p.allergenInfo,
    storageInfo: p.storageInfo,
    shelfLife: p.shelfLife,
    originCountry: p.originCountry,
    spiceLevel: p.spiceLevel,
    accentColor: p.accentColor,
    status: p.status,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNewArrival: p.isNewArrival,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    categoryId: p.categoryId,
    category: p.category,
    primaryImage: images[0]?.url ?? null,
    images,
    variants,
    startingPrice,
    totalStock,
    publishReadiness: readiness,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function listAdminProducts(params: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  status?: ProductStatus | "ALL";
  featured?: "all" | "featured" | "standard";
  stock?: "all" | "in_stock" | "low_stock" | "out_of_stock";
  sortBy?: "createdAt" | "name" | "updatedAt";
  sortDir?: "asc" | "desc";
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 12));
  const search = params.search?.trim();

  const where: Prisma.ProductWhereInput = {
    ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.featured === "featured"
      ? { isFeatured: true }
      : params.featured === "standard"
        ? { isFeatured: false }
        : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search } },
            { slug: { contains: search } },
            { variants: { some: { sku: { contains: search } } } },
          ],
        }
      : {}),
  };

  const sortBy = params.sortBy ?? "createdAt";
  const sortDir = params.sortDir ?? "desc";

  const rows = await prisma.product.findMany({
    where,
    orderBy: { [sortBy]: sortDir },
    include: {
      category: { select: { id: true, name: true, slug: true, isActive: true } },
      images: true,
      variants: true,
    },
  });

  const serialized = rows.map(serializeAdminProduct);

  const filteredByStock = serialized.filter((p) => {
    if (params.stock === "out_of_stock") {
      return p.variants.length === 0 || p.variants.every((v) => v.stock <= 0);
    }
    if (params.stock === "low_stock") {
      return p.variants.some((v) => v.stock > 0 && v.stock <= v.lowStockLimit);
    }
    if (params.stock === "in_stock") {
      return p.variants.some((v) => v.stock > 0);
    }
    return true;
  });

  const total = filteredByStock.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const items = filteredByStock.slice((page - 1) * limit, page * limit);

  return {
    items,
    meta: { page, limit, total, totalPages },
  };
}

export async function getAdminProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, slug: true, isActive: true } },
      images: true,
      variants: true,
    },
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }
  return serializeAdminProduct(product);
}

export async function createAdminProduct(
  input: {
    name: string;
    slug: string;
    categoryId: string;
    shortDescription?: string | null;
    description: string;
    ingredients?: string | null;
    nutritionInfo?: string | null;
    allergenInfo?: string | null;
    storageInfo?: string | null;
    shelfLife?: string | null;
    originCountry?: string | null;
    spiceLevel: number;
    accentColor?: string | null;
    status: ProductStatus;
    isFeatured: boolean;
    isBestSeller: boolean;
    isNewArrival: boolean;
    metaTitle?: string | null;
    metaDescription?: string | null;
    images: {
      url: string;
      alt?: string | null;
      sortOrder: number;
      isPrimary: boolean;
    }[];
    variants: {
      sku: string;
      weightGrams: number;
      price: number | null;
      compareAtPrice: number | null;
      stock: number;
      lowStockLimit: number;
      isActive: boolean;
    }[];
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true, isActive: true },
  });
  if (!category) {
    throw new AppError("INVALID_CATEGORY", "Selected category does not exist", 400);
  }

  const normalizedImages = input.images.map((img, idx) => ({
    url: validateImageUrl(img.url),
    alt: img.alt ?? null,
    sortOrder: img.sortOrder ?? idx,
    isPrimary: img.isPrimary,
  }));
  if (
    normalizedImages.length > 0 &&
    !normalizedImages.some((i) => i.isPrimary)
  ) {
    normalizedImages[0].isPrimary = true;
  }

  if (input.status === ProductStatus.ACTIVE) {
    const check = evaluatePublishReadiness({
      name: input.name,
      slug: input.slug,
      description: input.description,
      category,
      images: normalizedImages.map((img, i) => ({ id: String(i), ...img })),
      variants: input.variants,
    });
    if (!check.canPublish) {
      throw new AppError(
        "PUBLISH_REQUIREMENTS_NOT_MET",
        check.issues.join(" "),
        422,
        check.issues,
      );
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: input.name,
        slug: input.slug,
        categoryId: input.categoryId,
        shortDescription: input.shortDescription ?? null,
        description: input.description,
        ingredients: input.ingredients ?? null,
        nutritionInfo: input.nutritionInfo ?? null,
        allergenInfo: input.allergenInfo ?? null,
        storageInfo: input.storageInfo ?? null,
        shelfLife: input.shelfLife ?? null,
        originCountry: input.originCountry ?? null,
        spiceLevel: input.spiceLevel,
        accentColor: input.accentColor ? input.accentColor : null,
        status: input.status,
        isFeatured: input.isFeatured,
        isBestSeller: input.isBestSeller,
        isNewArrival: input.isNewArrival,
        metaTitle: input.metaTitle ?? null,
        metaDescription: input.metaDescription ?? null,
        images: normalizedImages.length
          ? {
              create: normalizedImages,
            }
          : undefined,
        variants: input.variants.length
          ? {
              create: input.variants.map((v) => ({
                sku: v.sku,
                weightGrams: v.weightGrams,
                price: v.price !== null ? new Prisma.Decimal(v.price) : null,
                compareAtPrice:
                  v.compareAtPrice !== null
                    ? new Prisma.Decimal(v.compareAtPrice)
                    : null,
                stock: v.stock,
                lowStockLimit: v.lowStockLimit,
                isActive: v.isActive,
              })),
            }
          : undefined,
      },
      include: {
        category: { select: { id: true, name: true, slug: true, isActive: true } },
        images: true,
        variants: true,
      },
    });

    for (const v of product.variants) {
      if (v.stock > 0) {
        await tx.inventoryMovement.create({
          data: {
            variantId: v.id,
            type: InventoryMovementType.STOCK_IN,
            quantity: v.stock,
            previousStock: 0,
            newStock: v.stock,
            note: "Initial stock upon product creation",
            createdById: actor.adminId,
          },
        });
      }
    }

    return product;
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PRODUCT_CREATED",
    resource: "Product",
    resourceId: created.id,
    metadata: { name: created.name, slug: created.slug, status: created.status },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(created.slug);

  return serializeAdminProduct(created);
}

export async function updateAdminProduct(
  id: string,
  input: {
    name?: string;
    slug?: string;
    categoryId?: string;
    shortDescription?: string | null;
    description?: string;
    ingredients?: string | null;
    nutritionInfo?: string | null;
    allergenInfo?: string | null;
    storageInfo?: string | null;
    shelfLife?: string | null;
    originCountry?: string | null;
    spiceLevel?: number;
    accentColor?: string | null;
    status?: ProductStatus;
    isFeatured?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    metaTitle?: string | null;
    metaDescription?: string | null;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, isActive: true } },
      images: { select: { id: true } },
      variants: { select: { id: true, isActive: true, price: true } },
    },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }

  let nextCategory = existing.category;
  if (input.categoryId && input.categoryId !== existing.categoryId) {
    const foundCat = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true, isActive: true },
    });
    if (!foundCat) {
      throw new AppError("INVALID_CATEGORY", "Selected category does not exist", 400);
    }
    nextCategory = foundCat;
  }

  const nextStatus = input.status ?? existing.status;
  if (nextStatus === ProductStatus.ACTIVE) {
    const check = evaluatePublishReadiness({
      name: input.name ?? existing.name,
      slug: input.slug ?? existing.slug,
      description: input.description ?? existing.description,
      category: nextCategory,
      images: existing.images,
      variants: existing.variants,
    });
    if (!check.canPublish) {
      throw new AppError(
        "PUBLISH_REQUIREMENTS_NOT_MET",
        check.issues.join(" "),
        422,
        check.issues,
      );
    }
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.shortDescription !== undefined
        ? { shortDescription: input.shortDescription }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.ingredients !== undefined
        ? { ingredients: input.ingredients }
        : {}),
      ...(input.nutritionInfo !== undefined
        ? { nutritionInfo: input.nutritionInfo }
        : {}),
      ...(input.allergenInfo !== undefined
        ? { allergenInfo: input.allergenInfo }
        : {}),
      ...(input.storageInfo !== undefined
        ? { storageInfo: input.storageInfo }
        : {}),
      ...(input.shelfLife !== undefined ? { shelfLife: input.shelfLife } : {}),
      ...(input.originCountry !== undefined
        ? { originCountry: input.originCountry }
        : {}),
      ...(input.spiceLevel !== undefined ? { spiceLevel: input.spiceLevel } : {}),
      ...(input.accentColor !== undefined
        ? { accentColor: input.accentColor || null }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
      ...(input.isBestSeller !== undefined
        ? { isBestSeller: input.isBestSeller }
        : {}),
      ...(input.isNewArrival !== undefined
        ? { isNewArrival: input.isNewArrival }
        : {}),
      ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle } : {}),
      ...(input.metaDescription !== undefined
        ? { metaDescription: input.metaDescription }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true, isActive: true } },
      images: true,
      variants: true,
    },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PRODUCT_UPDATED",
    resource: "Product",
    resourceId: updated.id,
    metadata: {
      name: updated.name,
      slug: updated.slug,
      status: updated.status,
      isFeatured: updated.isFeatured,
    },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(existing.slug);
  if (updated.slug !== existing.slug) {
    invalidateCatalogCache(updated.slug);
  }

  return serializeAdminProduct(updated);
}

export async function archiveAdminProduct(
  id: string,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }

  const archived = await prisma.product.update({
    where: { id },
    data: {
      status: ProductStatus.ARCHIVED,
      isFeatured: false,
    },
    include: {
      category: { select: { id: true, name: true, slug: true, isActive: true } },
      images: true,
      variants: true,
    },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PRODUCT_ARCHIVED",
    resource: "Product",
    resourceId: id,
    metadata: { name: archived.name, slug: archived.slug },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(archived.slug);
  return serializeAdminProduct(archived);
}

export async function bulkUpdateProductStatus(
  ids: string[],
  status: ProductStatus,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const uniqueIds = Array.from(new Set(ids));
  const products = await prisma.product.findMany({
    where: { id: { in: uniqueIds } },
    include: {
      category: { select: { isActive: true } },
      images: { select: { id: true } },
      variants: { select: { isActive: true, price: true } },
    },
  });

  if (products.length !== uniqueIds.length) {
    throw new AppError("NOT_FOUND", "One or more selected products were not found", 404);
  }

  if (status === ProductStatus.ACTIVE) {
    const blocked: string[] = [];
    for (const product of products) {
      const check = evaluatePublishReadiness(product);
      if (!check.canPublish) {
        blocked.push(`${product.name}: ${check.issues.join(" ")}`);
      }
    }
    if (blocked.length > 0) {
      throw new AppError(
        "PUBLISH_REQUIREMENTS_NOT_MET",
        `Cannot publish selected products. ${blocked.join(" | ")}`,
        422,
        blocked,
      );
    }
  }

  await prisma.product.updateMany({
    where: { id: { in: uniqueIds } },
    data: { status },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PRODUCT_BULK_STATUS_UPDATED",
    resource: "Product",
    metadata: { count: uniqueIds.length, status, ids: uniqueIds },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache();
  return { updatedCount: uniqueIds.length, status };
}

export async function createProductVariant(
  productId: string,
  input: {
    sku: string;
    weightGrams: number;
    price: number | null;
    compareAtPrice: number | null;
    stock: number;
    lowStockLimit: number;
    isActive: boolean;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, slug: true },
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }

  const created = await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.create({
      data: {
        productId,
        sku: input.sku,
        weightGrams: input.weightGrams,
        price: input.price !== null ? new Prisma.Decimal(input.price) : null,
        compareAtPrice:
          input.compareAtPrice !== null
            ? new Prisma.Decimal(input.compareAtPrice)
            : null,
        stock: input.stock,
        lowStockLimit: input.lowStockLimit,
        isActive: input.isActive,
      },
    });

    if (variant.stock > 0) {
      await tx.inventoryMovement.create({
        data: {
          variantId: variant.id,
          type: InventoryMovementType.STOCK_IN,
          quantity: variant.stock,
          previousStock: 0,
          newStock: variant.stock,
          note: "Initial stock for new variant",
          createdById: actor.adminId,
        },
      });
    }
    return variant;
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "VARIANT_CREATED",
    resource: "ProductVariant",
    resourceId: created.id,
    metadata: {
      productId,
      sku: created.sku,
      weightGrams: created.weightGrams,
      price: created.price !== null ? Number(created.price) : null,
    },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(product.slug);

  return {
    ...created,
    price: created.price !== null ? Number(created.price) : null,
    compareAtPrice:
      created.compareAtPrice !== null ? Number(created.compareAtPrice) : null,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateProductVariant(
  productId: string,
  variantId: string,
  input: {
    sku?: string;
    weightGrams?: number;
    price?: number | null;
    compareAtPrice?: number | null;
    lowStockLimit?: number;
    isActive?: boolean;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          status: true,
          variants: { select: { id: true, isActive: true, price: true } },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Product variant not found", 404);
  }

  const nextPrice =
    input.price !== undefined
      ? input.price
      : existing.price !== null
        ? Number(existing.price)
        : null;
  const nextCompareAtPrice =
    input.compareAtPrice !== undefined
      ? input.compareAtPrice
      : existing.compareAtPrice !== null
        ? Number(existing.compareAtPrice)
        : null;
  const nextIsActive = input.isActive ?? existing.isActive;

  if (nextPrice !== null && nextPrice <= 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Price must be greater than 0 (or empty for inactive draft variants)",
      422,
    );
  }
  if (nextIsActive && (nextPrice === null || nextPrice <= 0)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Active variants must have a valid price greater than 0",
      422,
    );
  }
  if (nextCompareAtPrice !== null && nextCompareAtPrice <= 0) {
    throw new AppError("VALIDATION_ERROR", "MRP must be greater than 0", 422);
  }
  if (
    nextPrice !== null &&
    nextCompareAtPrice !== null &&
    nextCompareAtPrice < nextPrice
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      "MRP cannot be lower than selling price",
      422,
    );
  }

  // Prevent breaking a published product's last active priced variant
  if (existing.product.status === ProductStatus.ACTIVE) {
    const otherValidActive = existing.product.variants.some(
      (v) =>
        v.id !== variantId &&
        v.isActive &&
        v.price !== null &&
        Number(v.price) > 0,
    );
    const selfValidActive = nextIsActive && nextPrice !== null && nextPrice > 0;
    if (!otherValidActive && !selfValidActive) {
      throw new AppError(
        "PUBLISH_REQUIREMENTS_NOT_MET",
        "Active products must keep at least one active variant with a valid price greater than 0.",
        422,
      );
    }
  }

  const updated = await prisma.productVariant.update({
    where: { id: variantId },
    data: {
      ...(input.sku !== undefined ? { sku: input.sku } : {}),
      ...(input.weightGrams !== undefined ? { weightGrams: input.weightGrams } : {}),
      ...(input.price !== undefined
        ? {
            price:
              input.price !== null ? new Prisma.Decimal(input.price) : null,
          }
        : {}),
      ...(input.compareAtPrice !== undefined
        ? {
            compareAtPrice:
              input.compareAtPrice !== null
                ? new Prisma.Decimal(input.compareAtPrice)
                : null,
          }
        : {}),
      ...(input.lowStockLimit !== undefined
        ? { lowStockLimit: input.lowStockLimit }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "VARIANT_UPDATED",
    resource: "ProductVariant",
    resourceId: updated.id,
    metadata: {
      productId,
      sku: updated.sku,
      previousPrice: existing.price !== null ? Number(existing.price) : null,
      newPrice: updated.price !== null ? Number(updated.price) : null,
      isActive: updated.isActive,
    },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(existing.product.slug);

  return {
    ...updated,
    price: updated.price !== null ? Number(updated.price) : null,
    compareAtPrice:
      updated.compareAtPrice !== null ? Number(updated.compareAtPrice) : null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteProductVariant(
  productId: string,
  variantId: string,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
    include: {
      product: {
        select: {
          slug: true,
          status: true,
          variants: { select: { id: true, isActive: true, price: true } },
        },
      },
      _count: { select: { orderItems: true, inventoryMovements: true } },
    },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Product variant not found", 404);
  }
  if (existing._count.orderItems > 0 || existing._count.inventoryMovements > 0) {
    throw new AppError(
      "VARIANT_HAS_HISTORY",
      "Cannot delete a variant with order or inventory movement history. Deactivate it instead.",
      409,
    );
  }

  if (existing.product.status === ProductStatus.ACTIVE) {
    const remainingValid = existing.product.variants.some(
      (v) =>
        v.id !== variantId &&
        v.isActive &&
        v.price !== null &&
        Number(v.price) > 0,
    );
    if (!remainingValid) {
      throw new AppError(
        "PUBLISH_REQUIREMENTS_NOT_MET",
        "Cannot delete the last valid active variant of a published product.",
        422,
      );
    }
  }

  await prisma.productVariant.delete({ where: { id: variantId } });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "VARIANT_DELETED",
    resource: "ProductVariant",
    resourceId: variantId,
    metadata: { productId, sku: existing.sku },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(existing.product.slug);
}

export async function handleProductImageAction(
  productId: string,
  input:
    | { action: "add"; url: string; alt?: string | null; isPrimary?: boolean }
    | {
        action: "update";
        imageId: string;
        url?: string;
        alt?: string | null;
        isPrimary?: boolean;
        sortOrder?: number;
      }
    | { action: "reorder"; orderedIds: string[] }
    | { action: "remove"; imageId: string },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }

  await prisma.$transaction(async (tx) => {
    if (input.action === "add") {
      const url = validateImageUrl(input.url);
      const makePrimary = input.isPrimary ?? product.images.length === 0;
      if (makePrimary) {
        await tx.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }
      await tx.productImage.create({
        data: {
          productId,
          url,
          alt: input.alt ?? null,
          isPrimary: makePrimary,
          sortOrder: product.images.length,
        },
      });
    } else if (input.action === "update") {
      const target = product.images.find((i) => i.id === input.imageId);
      if (!target) {
        throw new AppError("NOT_FOUND", "Product image not found", 404);
      }
      if (input.isPrimary) {
        await tx.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }
      await tx.productImage.update({
        where: { id: input.imageId },
        data: {
          ...(input.url !== undefined ? { url: validateImageUrl(input.url) } : {}),
          ...(input.alt !== undefined ? { alt: input.alt } : {}),
          ...(input.isPrimary !== undefined
            ? { isPrimary: input.isPrimary }
            : {}),
          ...(input.sortOrder !== undefined
            ? { sortOrder: input.sortOrder }
            : {}),
        },
      });
    } else if (input.action === "reorder") {
      for (let i = 0; i < input.orderedIds.length; i += 1) {
        await tx.productImage.updateMany({
          where: { id: input.orderedIds[i], productId },
          data: { sortOrder: i },
        });
      }
    } else if (input.action === "remove") {
      const target = product.images.find((i) => i.id === input.imageId);
      if (!target) {
        throw new AppError("NOT_FOUND", "Product image not found", 404);
      }
      if (product.status === ProductStatus.ACTIVE && product.images.length <= 1) {
        throw new AppError(
          "PUBLISH_REQUIREMENTS_NOT_MET",
          "Published products must keep at least one image.",
          422,
        );
      }
      await tx.productImage.delete({ where: { id: input.imageId } });
      if (target.isPrimary) {
        const remaining = product.images.filter((i) => i.id !== input.imageId);
        if (remaining[0]) {
          await tx.productImage.update({
            where: { id: remaining[0].id },
            data: { isPrimary: true },
          });
        }
      }
    }
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PRODUCT_IMAGES_UPDATED",
    resource: "Product",
    resourceId: productId,
    metadata: { action: input.action },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache(product.slug);

  const updatedImages = await prisma.productImage.findMany({
    where: { productId },
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
  });
  return updatedImages;
}

