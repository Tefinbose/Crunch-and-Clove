import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import { removeWishlistItem } from "@/lib/services/wishlist.service";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { id } = await context.params;

    const items = await removeWishlistItem(user.id, id);
    return apiSuccess({ items }, "Removed from wishlist");
  } catch (error) {
    return handleApiError(error);
  }
}

