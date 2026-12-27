import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { adjustVariantStock } from "@/lib/services/inventory.service";
import { inventoryAdjustSchema } from "@/lib/validations/catalog";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = inventoryAdjustSchema.parse(body);

    const adjustment = await adjustVariantStock(parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ adjustment }, "Stock adjusted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

