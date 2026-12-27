import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  createAdminCategory,
  listAdminCategories,
} from "@/lib/services/category.service";
import { categoryCreateSchema } from "@/lib/validations/catalog";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const search = request.nextUrl.searchParams.get("q") ?? undefined;
    const activeParam = request.nextUrl.searchParams.get("active");
    const active =
      activeParam === "active" || activeParam === "inactive"
        ? activeParam
        : "all";

    const categories = await listAdminCategories({ search, active });
    return apiSuccess({ categories }, "Categories loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = categoryCreateSchema.parse(body);

    const category = await createAdminCategory(parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ category }, "Category created successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

