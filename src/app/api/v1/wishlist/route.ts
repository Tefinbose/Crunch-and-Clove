import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { getUserWishlist } from "@/lib/services/wishlist.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await getUserWishlist(user.id);
    return apiSuccess({ items }, "Wishlist loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

