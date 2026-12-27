import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminInquiry,
  updateAdminInquiry,
} from "@/lib/services/inquiry.service";
import { adminInquiryUpdateSchema } from "@/lib/validations/content";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminInquiryUpdateSchema.parse(body);

    const inquiry = await updateAdminInquiry(
      id,
      parsed,
      admin.id,
      getClientIp(request),
    );
    return apiSuccess({ inquiry }, "Inquiry updated successfully");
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

    const result = await deleteAdminInquiry(id, admin.id, getClientIp(request));
    return apiSuccess(result, "Inquiry deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

