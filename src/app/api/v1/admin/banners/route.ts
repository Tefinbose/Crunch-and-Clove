import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  createAdminBanner,
  listAdminBanners,
  reorderAdminBanners,
} from "@/lib/services/banner.service";
import {
  bannerCreateSchema,
  bannerReorderSchema,
} from "@/lib/validations/content";

export async function GET() {
  try {
    await requireAdmin();
    const banners = await listAdminBanners();
    return apiSuccess({ banners }, "Admin banners loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = bannerCreateSchema.parse(body);

    const banner = await createAdminBanner(
      parsed,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess({ banner }, "Banner created successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = bannerReorderSchema.parse(body);

    const banners = await reorderAdminBanners(
      parsed.orderedIds,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess({ banners }, "Banners reordered successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

