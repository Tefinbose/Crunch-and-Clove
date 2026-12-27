import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import {
  removeCartItemForUser,
  updateCartItemQuantityForUser,
} from "@/lib/services/cart.service";
import { cartUpdateItemSchema } from "@/lib/validations/cart";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = cartUpdateItemSchema.parse(body);

    const cart = await updateCartItemQuantityForUser(user.id, id, parsed.quantity);
    return apiSuccess({ cart }, "Cart updated");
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
    const user = await requireAuth();
    const { id } = await context.params;

    const cart = await removeCartItemForUser(user.id, id);
    return apiSuccess({ cart }, "Item removed from bag");
  } catch (error) {
    return handleApiError(error);
  }
}

