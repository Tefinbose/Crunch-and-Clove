import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85";

export type WishlistItemDTO = {
  id: string;
  productId: string;
  createdAt: string;
  isAvailable: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    primaryImage: string;
    categoryName: string;
    startingPrice: number | null;
    hasPurchasableVariant: boolean;
    defaultVariant: {
      id: string;
      sku: string;
      weightLabel: string;
      price: number | null;
      stock: number;
      isPurchasable: boolean;
    } | null;
  };
};

export async function getUserWishlist(userId: string): Promise<WishlistItemDTO[]> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            include: {
              category: { select: { name: true, isActive: true } },
              images: {
                orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                take: 1,
              },
              variants: {
                where: { isActive: true },
                orderBy: { weightGrams: "asc" },
              },
            },
          },
        },
      },
    },
  });

  if (!wishlist) return [];

  return wishlist.items.map((item) => {
    const p = item.product;
    const isAvailable =
      p.status === ProductStatus.ACTIVE && p.category.isActive;
    const variants = p.variants.map((v) => {
      const price = v.price !== null ? Number(v.price) : null;
      return {
        id: v.id,
        sku: v.sku,
        weightLabel: `${v.weightGrams} g`,
        price,
        stock: v.stock,
        isPurchasable:
          isAvailable &&
          v.isActive &&
          price !== null &&
          price > 0 &&
          v.stock > 0,
      };
    });
    const priced = variants
      .map((v) => v.price)
      .filter((val): val is number => val !== null && val > 0);
    const defaultVariant =
      variants.find((v) => v.isPurchasable) ?? variants[0] ?? null;

    return {
      id: item.id,
      productId: p.id,
      createdAt: item.createdAt.toISOString(),
      isAvailable,
      product: {
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        primaryImage: p.images[0]?.url ?? FALLBACK_IMAGE,
        categoryName: p.category.name,
        startingPrice: priced.length > 0 ? Math.min(...priced) : null,
        hasPurchasableVariant: variants.some((v) => v.isPurchasable),
        defaultVariant,
      },
    };
  });
}

export async function addWishlistItem(
  userId: string,
  productId: string,
): Promise<WishlistItemDTO[]> {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      status: ProductStatus.ACTIVE,
      category: { isActive: true },
    },
    select: { id: true },
  });

  if (!product) {
    throw new AppError("NOT_FOUND", "Product not found or unavailable", 404);
  }

  await prisma.$transaction(async (tx) => {
    const wishlist = await tx.wishlist.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: { id: true },
    });

    await tx.wishlistItem.upsert({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId: product.id,
        },
      },
      create: {
        wishlistId: wishlist.id,
        productId: product.id,
      },
      update: {},
    });
  });

  return getUserWishlist(userId);
}

export async function removeWishlistItem(
  userId: string,
  itemOrProductId: string,
): Promise<WishlistItemDTO[]> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!wishlist) {
    throw new AppError("NOT_FOUND", "Wishlist item not found", 404);
  }

  const deleted = await prisma.wishlistItem.deleteMany({
    where: {
      wishlistId: wishlist.id,
      OR: [{ id: itemOrProductId }, { productId: itemOrProductId }],
    },
  });

  if (deleted.count === 0) {
    throw new AppError("NOT_FOUND", "Wishlist item not found", 404);
  }

  return getUserWishlist(userId);
}

