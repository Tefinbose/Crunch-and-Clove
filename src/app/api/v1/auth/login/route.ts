import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, AppError, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { verifyPassword } from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/lib/auth/rate-limit";
import { createUserSession } from "@/lib/auth/session";
import { logAdminActivity } from "@/lib/services/activity.service";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ipAddress = getClientIp(request);
    const body = await request.json();
    const input = loginSchema.parse(body);
    const portal = body?.portal === "admin" ? "admin" : "customer";

    await checkLoginRateLimit(input.email, ipAddress);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        password: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.password) {
      await recordFailedLoginAttempt(input.email, ipAddress);
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    }

    const valid = await verifyPassword(input.password, user.password);
    if (!valid) {
      await recordFailedLoginAttempt(input.email, ipAddress);
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    }

    if (!user.isActive) {
      throw new AppError(
        "ACCOUNT_DISABLED",
        "This account has been deactivated. Contact support.",
        403,
      );
    }

    if (portal === "admin" && user.role !== UserRole.ADMIN) {
      await recordFailedLoginAttempt(input.email, ipAddress);
      throw new AppError(
        "FORBIDDEN",
        "Administrator privileges are required to sign in here",
        403,
      );
    }

    await clearLoginRateLimit(input.email, ipAddress);
    const expiresAt = await createUserSession(user.id);

    if (user.role === UserRole.ADMIN) {
      await logAdminActivity({
        adminId: user.id,
        action: "ADMIN_LOGIN",
        resource: "Session",
        ipAddress,
      });
    }

    return apiSuccess(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          image: user.image,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
        },
        expiresAt: expiresAt.toISOString(),
      },
      "Signed in successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}

