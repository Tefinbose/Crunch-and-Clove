import { UserRole } from "@prisma/client";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { getCurrentUser, revokeCurrentSession } from "@/lib/auth/session";
import { logAdminActivity } from "@/lib/services/activity.service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await getCurrentUser();
    const ipAddress = getClientIp(request);

    if (user?.role === UserRole.ADMIN) {
      await logAdminActivity({
        adminId: user.id,
        action: "ADMIN_LOGOUT",
        resource: "Session",
        ipAddress,
      });
    }

    await revokeCurrentSession();
    return apiSuccess({ loggedOut: true }, "Signed out successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

