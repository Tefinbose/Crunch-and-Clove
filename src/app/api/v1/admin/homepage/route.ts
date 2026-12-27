import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminHomepageWorkspace,
  updateAdminHomepageConfig,
} from "@/lib/services/content.service";
import { homepageConfigUpdateSchema } from "@/lib/validations/content";

export async function GET() {
  try {
    await requireAdmin();
    const workspace = await getAdminHomepageWorkspace();
    return apiSuccess(workspace, "Homepage settings loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = homepageConfigUpdateSchema.parse(body);

    const workspace = await updateAdminHomepageConfig(
      parsed,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess(workspace, "Homepage settings updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

