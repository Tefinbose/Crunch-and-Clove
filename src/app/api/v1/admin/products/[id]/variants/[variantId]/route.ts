import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteProductVariant,
  updateProductVariant,
} from "@/lib/services/product.service";
import { variantUpdateSchema } from "@/lib/validations/catalog";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; variantId: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id, variantId } = await context.params;
    const body = await request.json();
    const parsed = variantUpdateSchema.parse(body);

    const variant = await updateProductVariant(id, variantId, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ variant }, "Variant updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; variantId: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id, variantId } = await context.params;

    await deleteProductVariant(id, variantId, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ deletedId: variantId }, "Variant deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

