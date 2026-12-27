import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminContentWorkspace,
  updateAdminContentPage,
  updateAdminSiteContentSettings,
} from "@/lib/services/content.service";
import {
  contentPageUpdateSchema,
  siteContentSettingsSchema,
} from "@/lib/validations/content";

export async function GET() {
  try {
    await requireAdmin();
    const workspace = await getAdminContentWorkspace();
    return apiSuccess(workspace, "Website content workspace loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = (await request.json()) as Record<string, unknown>;
    const kind = body?.kind;

    if (kind === "site") {
      const parsed = siteContentSettingsSchema.parse(body.data ?? body);
      const siteSettings = await updateAdminSiteContentSettings(
        {
          ...parsed,
          socialInstagramUrl: parsed.socialInstagramUrl ?? null,
          socialFacebookUrl: parsed.socialFacebookUrl ?? null,
        },
        admin.id,
        getClientIp(request),
      );
      return apiSuccess({ siteSettings }, "Contact and footer details updated");
    }

    if (kind === "page" || typeof body?.slug === "string") {
      const parsed = contentPageUpdateSchema.parse(body.data ?? body);
      const page = await updateAdminContentPage(
        parsed,
        admin.id,
        getClientIp(request),
      );
      return apiSuccess({ page }, "Content page updated successfully");
    }

    throw new AppError(
      "VALIDATION_ERROR",
      "Specify kind ('page' or 'site') in request payload",
      400,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

