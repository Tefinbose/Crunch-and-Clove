import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminSubscriber,
  updateAdminSubscriberStatus,
} from "@/lib/services/newsletter.service";
import { adminNewsletterUpdateSchema } from "@/lib/validations/content";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminNewsletterUpdateSchema.parse(body);

    const subscriber = await updateAdminSubscriberStatus(
      id,
      parsed.status,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess({ subscriber }, "Subscriber status updated");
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

    const result = await deleteAdminSubscriber(
      id,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess(result, "Subscriber removed successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

