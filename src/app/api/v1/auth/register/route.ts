import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, AppError, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { hashPassword } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const input = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing) {
      throw new AppError(
        "EMAIL_IN_USE",
        "An account with this email already exists",
        409,
      );
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        password: passwordHash,
        role: UserRole.CUSTOMER,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await createUserSession(user.id);

    return apiSuccess(
      { user },
      "Account registered successfully",
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

