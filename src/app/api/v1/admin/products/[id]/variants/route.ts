import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { createProductVariant } from "@/lib/services/product.service";
import { variantInputSchema } from "@/lib/validations/catalog";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = variantInputSchema.parse(body);

    const variant = await createProductVariant(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ variant }, "Variant created successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

