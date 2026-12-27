import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import { logAdminActivity } from "@/lib/services/activity.service";
import { validateImageUrl } from "@/lib/storage/cloudinary";

export async function listAdminCategories(options?: {
  search?: string;
  active?: "all" | "active" | "inactive";
}) {
  const search = options?.search?.trim();
  const active = options?.active ?? "all";

  const categories = await prisma.category.findMany({
    where: {
      ...(active === "active"
        ? { isActive: true }
        : active === "inactive"
          ? { isActive: false }
          : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { slug: { contains: search } },
              { description: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { products: true } },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    accentColor: c.accentColor,
    isActive: c.isActive,
    showOnHomepage: c.showOnHomepage,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));
}

export async function createAdminCategory(
  input: {
    name: string;
    slug: string;
    description?: string | null;
    image?: string | null;
    accentColor?: string | null;
    isActive: boolean;
    showOnHomepage: boolean;
    sortOrder: number;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const image = input.image ? validateImageUrl(input.image) : null;

  const created = await prisma.category.create({
    data: {
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      image,
      accentColor: input.accentColor ? input.accentColor : null,
      isActive: input.isActive,
      showOnHomepage: input.showOnHomepage,
      sortOrder: input.sortOrder,
    },
    include: { _count: { select: { products: true } } },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "CATEGORY_CREATED",
    resource: "Category",
    resourceId: created.id,
    metadata: { name: created.name, slug: created.slug },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache();

  return {
    ...created,
    productCount: created._count.products,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateAdminCategory(
  id: string,
  input: {
    name?: string;
    slug?: string;
    description?: string | null;
    image?: string | null;
    accentColor?: string | null;
    isActive?: boolean;
    showOnHomepage?: boolean;
    sortOrder?: number;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Category not found", 404);
  }

  let nextImage: string | null | undefined = undefined;
  if (input.image !== undefined) {
    nextImage = input.image ? validateImageUrl(input.image) : null;
  }

  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(nextImage !== undefined ? { image: nextImage } : {}),
      ...(input.accentColor !== undefined
        ? { accentColor: input.accentColor || null }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.showOnHomepage !== undefined
        ? { showOnHomepage: input.showOnHomepage }
        : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
    include: { _count: { select: { products: true } } },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "CATEGORY_UPDATED",
    resource: "Category",
    resourceId: updated.id,
    metadata: {
      name: updated.name,
      slug: updated.slug,
      isActive: updated.isActive,
    },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache();

  return {
    ...updated,
    productCount: updated._count.products,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteAdminCategory(
  id: string,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Category not found", 404);
  }
  if (existing._count.products > 0) {
    throw new AppError(
      "CATEGORY_HAS_PRODUCTS",
      `Cannot delete category with ${existing._count.products} assigned product(s). Reassign products or deactivate the category instead.`,
      409,
    );
  }

  await prisma.category.delete({ where: { id } });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "CATEGORY_DELETED",
    resource: "Category",
    resourceId: id,
    metadata: { name: existing.name, slug: existing.slug },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache();
}

