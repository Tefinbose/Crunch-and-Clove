import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminReview,
  moderateAdminReview,
} from "@/lib/services/review.service";
import { adminReviewModerationSchema } from "@/lib/validations/content";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminReviewModerationSchema.parse(body);

    const review = await moderateAdminReview(
      id,
      parsed.isApproved,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess(
      { review },
      parsed.isApproved ? "Review approved and published" : "Review hidden",
    );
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

    const result = await deleteAdminReview(id, admin.id, getClientIp(request));
    return apiSuccess(result, "Review deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

