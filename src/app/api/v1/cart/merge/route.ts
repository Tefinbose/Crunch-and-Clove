import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import { mergeGuestCartForUser } from "@/lib/services/cart.service";
import { cartMergeSchema } from "@/lib/validations/cart";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const body = await request.json();
    const parsed = cartMergeSchema.parse(body);

    const cart = await mergeGuestCartForUser(user.id, parsed.items);
    return apiSuccess({ cart }, "Cart merged successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

