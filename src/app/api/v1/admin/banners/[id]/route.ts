import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminBanner,
  updateAdminBanner,
} from "@/lib/services/banner.service";
import { bannerUpdateSchema } from "@/lib/validations/content";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = bannerUpdateSchema.parse(body);

    const banner = await updateAdminBanner(
      id,
      parsed,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess({ banner }, "Banner updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;

    const result = await deleteAdminBanner(id, admin.id, getClientIp(request));
    return apiSuccess(result, "Banner deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

