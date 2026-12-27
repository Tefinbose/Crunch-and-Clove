import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import { addCartItemForUser } from "@/lib/services/cart.service";
import { cartAddItemSchema } from "@/lib/validations/cart";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const body = await request.json();
    const parsed = cartAddItemSchema.parse(body);

    const cart = await addCartItemForUser(user.id, parsed);
    return apiSuccess({ cart }, "Item added to bag", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

