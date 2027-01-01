import { cacheLife, cacheTag } from "next/cache";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CATALOG_CACHE_TAGS } from "@/lib/cache/catalog-cache";

export type StorefrontCategoryDTO = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  accentColor: string | null;
  showOnHomepage: boolean;
  sortOrder: number;
};

export type StorefrontVariantDTO = {
  id: string;
  sku: string;
  weightGrams: number;
  weightLabel: string;
  price: number | null;
  compareAtPrice: number | null;
  stock: number;
  lowStockLimit: number;
  isActive: boolean;
  isPurchasable: boolean;
};

export type StorefrontProductImageDTO = {
  id: string;
  url: string;
  alt: string | null;
  sortOrder: number;
  isPrimary: boolean;
};

export type StorefrontProductDTO = {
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
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  primaryImage: string;
  images: StorefrontProductImageDTO[];
  variants: StorefrontVariantDTO[];
  startingPrice: number | null;
  totalStock: number;
  hasPurchasableVariant: boolean;
};

function mapProduct(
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
    isFeatured: boolean;
    isBestSeller: boolean;
    isNewArrival: boolean;
    metaTitle: string | null;
    metaDescription: string | null;
    category: { id: string; name: string; slug: string };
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
    }[];
  },
): StorefrontProductDTO {
  const orderedImages = [...p.images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  const activeVariants: StorefrontVariantDTO[] = p.variants
    .filter((v) => v.isActive)
    .sort((a, b) => a.weightGrams - b.weightGrams)
    .map((v) => {
      const price = v.price !== null && v.price !== undefined ? Number(v.price) : null;
      const compareAtPrice =
        v.compareAtPrice !== null && v.compareAtPrice !== undefined
          ? Number(v.compareAtPrice)
          : null;
      const isPurchasable = Boolean(
        v.isActive && price !== null && price > 0 && v.stock > 0,
      );
      return {
        id: v.id,
        sku: v.sku,
        weightGrams: v.weightGrams,
        weightLabel: `${v.weightGrams} g`,
        price,
        compareAtPrice,
        stock: v.stock,
        lowStockLimit: v.lowStockLimit,
        isActive: v.isActive,
        isPurchasable,
      };
    });

  const priced = activeVariants
    .map((v) => v.price)
    .filter((val): val is number => val !== null && val > 0);
  const startingPrice = priced.length > 0 ? Math.min(...priced) : null;
  const totalStock = activeVariants.reduce(
    (sum, v) => sum + Math.max(0, v.stock),
    0,
  );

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
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNewArrival: p.isNewArrival,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    category: p.category,
    primaryImage:
      orderedImages[0]?.url ??
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85",
    images: orderedImages,
    variants: activeVariants,
    startingPrice,
    totalStock,
    hasPurchasableVariant: activeVariants.some((v) => v.isPurchasable),
  };
}

export async function getStorefrontCategories(options?: {
  homepageOnly?: boolean;
}): Promise<StorefrontCategoryDTO[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag(CATALOG_CACHE_TAGS.categories);

  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
      ...(options?.homepageOnly ? { showOnHomepage: true } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      accentColor: true,
      showOnHomepage: true,
      sortOrder: true,
    },
  });

  return categories;
}

export async function getStorefrontProducts(options?: {
  categorySlug?: string;
  search?: string;
  featuredOnly?: boolean;
}): Promise<StorefrontProductDTO[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag(CATALOG_CACHE_TAGS.products, CATALOG_CACHE_TAGS.categories);

  const search = options?.search?.trim();
  const categorySlug = options?.categorySlug?.trim().toLowerCase();

  const products = await prisma.product.findMany({
    where: {
      status: ProductStatus.ACTIVE,
      category: {
        isActive: true,
        ...(categorySlug && categorySlug !== "all"
          ? { slug: categorySlug }
          : {}),
      },
      ...(options?.featuredOnly ? { isFeatured: true } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { shortDescription: { contains: search } },
              { description: { contains: search } },
              { category: { name: { contains: search } } },
            ],
          }
        : {}),
    },
    orderBy: [
      { isFeatured: "desc" },
      { isBestSeller: "desc" },
      { createdAt: "desc" },
    ],
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: true,
      variants: true,
    },
  });

  return products.map(mapProduct);
}

export async function getFeaturedStorefrontProducts(): Promise<
  StorefrontProductDTO[]
> {
  const featured = await getStorefrontProducts({ featuredOnly: true });
  if (featured.length > 0) return featured;
  return getStorefrontProducts();
}

export async function getStorefrontProductBySlug(
  slug: string,
): Promise<StorefrontProductDTO | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag(CATALOG_CACHE_TAGS.products, CATALOG_CACHE_TAGS.categories);

  const product = await prisma.product.findFirst({
    where: {
      slug,
      status: ProductStatus.ACTIVE,
      category: { isActive: true },
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: true,
      variants: true,
    },
  });

  return product ? mapProduct(product) : null;
}

export async function getRelatedStorefrontProducts(
  excludeSlug: string,
): Promise<StorefrontProductDTO[]> {
  const all = await getStorefrontProducts();
  return all.filter((p) => p.slug !== excludeSlug).slice(0, 3);
}

