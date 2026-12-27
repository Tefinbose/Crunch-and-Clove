import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { handleProductImageAction } from "@/lib/services/product.service";
import { productImageActionSchema } from "@/lib/validations/catalog";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = productImageActionSchema.parse(body);

    const images = await handleProductImageAction(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ images }, "Product images updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

