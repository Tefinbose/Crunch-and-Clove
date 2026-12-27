import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import {
  clearCartForUser,
  getSerializedUserCart,
} from "@/lib/services/cart.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const cart = await getSerializedUserCart(user.id);
    return apiSuccess({ cart }, "Cart loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const cart = await clearCartForUser(user.id);
    return apiSuccess({ cart }, "Cart cleared");
  } catch (error) {
    return handleApiError(error);
  }
}

