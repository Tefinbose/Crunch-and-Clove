import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";

export async function GET() {
  try {
    const user = await requireAuth();
    return apiSuccess({ user }, "Authenticated user retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

