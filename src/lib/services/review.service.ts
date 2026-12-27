import { cacheLife, cacheTag } from "next/cache";
import { OrderStatus, Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { CONTENT_CACHE_TAGS, invalidateReviewsCache } from "@/lib/cache/content-cache";
import { logAdminActivity } from "@/lib/services/activity.service";

export type PublicReviewDTO = {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  customerName: string;
  verifiedPurchase: boolean;
  createdAt: string;
};

export type PublicProductReviewsPayload = {
  averageRating: number;
  reviewCount: number;
  reviews: PublicReviewDTO[];
};

export type AdminReviewDTO = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  userId: string;
  customerName: string;
  customerEmail: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  isApproved: boolean;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
};

async function getCachedApprovedReviews(
  slug: string,
): Promise<PublicProductReviewsPayload> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CONTENT_CACHE_TAGS.reviews);

  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!product || product.status !== ProductStatus.ACTIVE) {
    return { averageRating: 0, reviewCount: 0, reviews: [] };
  }

  const rows = await prisma.review.findMany({
    where: { productId: product.id, isApproved: true },
    include: {
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const userIds = rows.map((r) => r.userId);
  const purchasedUserRows =
    userIds.length > 0
      ? await prisma.order.findMany({
        where: {
          userId: { in: userIds },
          status: OrderStatus.DELIVERED,
          items: { some: { variant: { productId: product.id } } },
        },
        select: { userId: true },
        distinct: ["userId"],
      })
      : [];
  const verifiedUserIds = new Set(
    purchasedUserRows.map((o) => o.userId).filter(Boolean),
  );

  const totalRating = rows.reduce((sum, r) => sum + r.rating, 0);
  const averageRating =
    rows.length > 0 ? Math.round((totalRating / rows.length) * 10) / 10 : 0;

  return {
    averageRating,
    reviewCount: rows.length,
    reviews: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      customerName: r.user.name?.trim() || "Crunch & Clove Customer",
      verifiedPurchase: verifiedUserIds.has(r.userId),
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getPublicProductReviews(
  slug: string,
  userId?: string | null,
) {
  const base = await getCachedApprovedReviews(slug);

  if (!userId) {
    return {
      ...base,
      viewer: {
        isAuthenticated: false,
        canReview: false,
        hasReviewed: false,
        existingReview: null as {
          id: string;
          rating: number;
          title: string | null;
          comment: string | null;
          isApproved: boolean;
        } | null,
      },
    };
  }

  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!product || product.status !== ProductStatus.ACTIVE) {
    return {
      ...base,
      viewer: {
        isAuthenticated: true,
        canReview: false,
        hasReviewed: false,
        existingReview: null,
      },
    };
  }

  const [existingReview, verifiedOrder] = await Promise.all([
    prisma.review.findUnique({
      where: { productId_userId: { productId: product.id, userId } },
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        isApproved: true,
      },
    }),
    prisma.order.findFirst({
      where: {
        userId,
        status: OrderStatus.DELIVERED,
        items: { some: { variant: { productId: product.id } } },
      },
      select: { id: true },
    }),
  ]);

  return {
    ...base,
    viewer: {
      isAuthenticated: true,
      canReview: Boolean(verifiedOrder) && !existingReview,
      hasReviewed: Boolean(existingReview),
      existingReview,
    },
  };
}

export async function submitVerifiedProductReview(
  userId: string,
  slug: string,
  input: {
    rating: number;
    title?: string | null;
    comment: string;
  },
) {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, status: true },
  });

  if (!product || product.status !== ProductStatus.ACTIVE) {
    throw new AppError("NOT_FOUND", "Product not found", 404);
  }

  const verifiedOrder = await prisma.order.findFirst({
    where: {
      userId,
      status: OrderStatus.DELIVERED,
      items: { some: { variant: { productId: product.id } } },
    },
    select: { id: true },
  });

  if (!verifiedOrder) {
    throw new AppError(
      "VERIFIED_PURCHASE_REQUIRED",
      "Only customers with a delivered order containing this product can leave a verified review.",
      403,
    );
  }

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId: product.id, userId } },
  });

  if (existing) {
    throw new AppError(
      "REVIEW_ALREADY_EXISTS",
      "You have already submitted a review for this product.",
      409,
    );
  }

  const review = await prisma.review.create({
    data: {
      productId: product.id,
      userId,
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment,
      isApproved: false,
    },
  });

  invalidateReviewsCache(product.slug);

  return {
    id: review.id,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    isApproved: review.isApproved,
    createdAt: review.createdAt.toISOString(),
  };
}

export async function listAdminReviews(params: {
  status?: "all" | "pending" | "approved";
  rating?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));
  const where: Prisma.ReviewWhereInput = {};

  if (params.status === "pending") {
    where.isApproved = false;
  } else if (params.status === "approved") {
    where.isApproved = true;
  }

  if (params.rating && params.rating >= 1 && params.rating <= 5) {
    where.rating = params.rating;
  }

  const search = params.search?.trim();
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { comment: { contains: search } },
      { product: { name: { contains: search } } },
      { user: { name: { contains: search } } },
      { user: { email: { contains: search } } },
    ];
  }

  const [total, approvedCount, pendingCount, rows] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.count({ where: { isApproved: true } }),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.review.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  // Verify purchase eligibility for each listed review
  const verifiedSet = new Set<string>();
  if (rows.length > 0) {
    const orders = await prisma.order.findMany({
      where: {
        userId: { in: rows.map((r) => r.userId) },
        status: OrderStatus.DELIVERED,
        items: {
          some: { variant: { productId: { in: rows.map((r) => r.productId) } } },
        },
      },
      select: {
        userId: true,
        items: { select: { variant: { select: { productId: true } } } },
      },
    });
    for (const o of orders) {
      if (!o.userId) continue;
      for (const item of o.items) {
        if (item.variant) {
          verifiedSet.add(`${o.userId}:${item.variant.productId}`);
        }
      }
    }
  }

  return {
    items: rows.map(
      (r): AdminReviewDTO => ({
        id: r.id,
        productId: r.product.id,
        productName: r.product.name,
        productSlug: r.product.slug,
        userId: r.user.id,
        customerName: r.user.name?.trim() || "Customer",
        customerEmail: r.user.email,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isApproved: r.isApproved,
        verifiedPurchase: verifiedSet.has(`${r.userId}:${r.productId}`),
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }),
    ),
    summary: {
      totalAll: approvedCount + pendingCount,
      approvedCount,
      pendingCount,
    },
    meta: {
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function moderateAdminReview(
  id: string,
  isApproved: boolean,
  adminId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.review.findUnique({
    where: { id },
    include: { product: { select: { slug: true, name: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Review not found", 404);
  }

  const updated = await prisma.review.update({
    where: { id },
    data: { isApproved },
  });

  await logAdminActivity({
    adminId,
    action: isApproved ? "APPROVE_REVIEW" : "HIDE_REVIEW",
    resource: "Review",
    resourceId: updated.id,
    metadata: { productName: existing.product.name, isApproved },
    ipAddress,
  });

  invalidateReviewsCache(existing.product.slug);
  return { id: updated.id, isApproved: updated.isApproved };
}

export async function deleteAdminReview(
  id: string,
  adminId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.review.findUnique({
    where: { id },
    include: { product: { select: { slug: true, name: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Review not found", 404);
  }

  await prisma.review.delete({ where: { id } });

  await logAdminActivity({
    adminId,
    action: "DELETE_REVIEW",
    resource: "Review",
    resourceId: id,
    metadata: { productName: existing.product.name },
    ipAddress,
  });

  invalidateReviewsCache(existing.product.slug);
  return { deleted: true, id };
}

