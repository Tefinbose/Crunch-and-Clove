import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import { addWishlistItem } from "@/lib/services/wishlist.service";
import { wishlistAddSchema } from "@/lib/validations/cart";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const body = await request.json();
    const parsed = wishlistAddSchema.parse(body);

    const items = await addWishlistItem(user.id, parsed.productId);
    return apiSuccess({ items }, "Added to wishlist", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

