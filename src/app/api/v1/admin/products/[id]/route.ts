import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  archiveAdminProduct,
  getAdminProductById,
  updateAdminProduct,
} from "@/lib/services/product.service";
import { productUpdateSchema } from "@/lib/validations/catalog";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const product = await getAdminProductById(id);
    return apiSuccess({ product }, "Product loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = productUpdateSchema.parse(body);

    const product = await updateAdminProduct(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ product }, "Product updated successfully");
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

    const product = await archiveAdminProduct(id, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ product }, "Product archived successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

