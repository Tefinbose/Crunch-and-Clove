import { NextRequest } from "next/server";
import { ProductStatus } from "@prisma/client";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  bulkUpdateProductStatus,
  createAdminProduct,
  listAdminProducts,
} from "@/lib/services/product.service";
import {
  bulkProductStatusSchema,
  productCreateSchema,
} from "@/lib/validations/catalog";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1") || 1;
    const limit = Number(sp.get("limit") ?? "12") || 12;
    const search = sp.get("q") ?? undefined;
    const categoryId = sp.get("categoryId") ?? undefined;
    const rawStatus = sp.get("status");
    const status =
      rawStatus === "DRAFT" || rawStatus === "ACTIVE" || rawStatus === "ARCHIVED"
        ? (rawStatus as ProductStatus)
        : "ALL";
    const rawFeatured = sp.get("featured");
    const featured =
      rawFeatured === "featured" || rawFeatured === "standard"
        ? rawFeatured
        : "all";
    const rawStock = sp.get("stock");
    const stock =
      rawStock === "in_stock" ||
      rawStock === "low_stock" ||
      rawStock === "out_of_stock"
        ? rawStock
        : "all";
    const rawSortBy = sp.get("sortBy");
    const sortBy =
      rawSortBy === "name" || rawSortBy === "updatedAt"
        ? rawSortBy
        : "createdAt";
    const sortDir = sp.get("sortDir") === "asc" ? "asc" : "desc";

    const result = await listAdminProducts({
      page,
      limit,
      search,
      categoryId,
      status,
      featured,
      stock,
      sortBy,
      sortDir,
    });

    return apiSuccess({ items: result.items }, "Products loaded", 200, result.meta);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = productCreateSchema.parse(body);

    const product = await createAdminProduct(parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ product }, "Product created successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = bulkProductStatusSchema.parse(body);

    const result = await bulkUpdateProductStatus(parsed.ids, parsed.status, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess(result, "Product statuses updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

