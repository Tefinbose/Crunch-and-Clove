import { prisma } from "@/lib/prisma";
import { apiSuccess, AppError, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/session";
import { logAdminActivity } from "@/lib/services/activity.service";
import {
  adminPasswordChangeSchema,
  adminProfileUpdateSchema,
} from "@/lib/validations/auth";

export async function GET() {
  try {
    const admin = await requireAdmin();
    return apiSuccess({ user: admin }, "Admin profile retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const ipAddress = getClientIp(request);
    const body = await request.json();

    if (body?.intent === "password") {
      const input = adminPasswordChangeSchema.parse(body);
      const record = await prisma.user.findUnique({
        where: { id: admin.id },
        select: { password: true },
      });

      if (!record?.password) {
        throw new AppError(
          "INVALID_PASSWORD",
          "No password is configured for this account",
          400,
        );
      }

      const matches = await verifyPassword(
        input.currentPassword,
        record.password,
      );
      if (!matches) {
        throw new AppError(
          "INVALID_PASSWORD",
          "Current password is incorrect",
          400,
        );
      }

      const nextHash = await hashPassword(input.newPassword);
      await prisma.user.update({
        where: { id: admin.id },
        data: { password: nextHash },
      });

      await logAdminActivity({
        adminId: admin.id,
        action: "CHANGE_PASSWORD",
        resource: "User",
        resourceId: admin.id,
        ipAddress,
      });

      return apiSuccess({ updated: true }, "Password updated successfully");
    }

    const input = adminProfileUpdateSchema.parse(body);
    const updated = await prisma.user.update({
      where: { id: admin.id },
      data: {
        name: input.name,
        phone: input.phone || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await logAdminActivity({
      adminId: admin.id,
      action: "UPDATE_PROFILE",
      resource: "User",
      resourceId: admin.id,
      metadata: { name: updated.name },
      ipAddress,
    });

    return apiSuccess({ user: updated }, "Profile updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

