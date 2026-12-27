import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { adminPaymentAction } from "@/lib/services/payment.service";
import { adminPaymentActionSchema } from "@/lib/validations/checkout";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminPaymentActionSchema.parse(body);

    const payment = await adminPaymentAction(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ payment }, "Payment updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

