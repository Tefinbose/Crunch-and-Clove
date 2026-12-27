import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminStoreSettingsWorkspace,
  updateAdminStoreSettings,
} from "@/lib/services/settings.service";
import { storeSettingsUpdateSchema } from "@/lib/validations/settings";

export async function GET() {
  try {
    await requireAdmin();
    const workspace = await getAdminStoreSettingsWorkspace();
    return apiSuccess(workspace, "Store settings loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = storeSettingsUpdateSchema.parse(body);

    const workspace = await updateAdminStoreSettings(
      parsed,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess(workspace, "Store settings saved and synced");
  } catch (error) {
    return handleApiError(error);
  }
}

