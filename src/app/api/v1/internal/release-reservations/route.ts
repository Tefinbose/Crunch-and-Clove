import crypto from "crypto";
import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/session";
import { UserRole } from "@prisma/client";
import { releaseExpiredReservations } from "@/lib/services/reservation.service";

async function authorizeCronOrAdmin(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader?.startsWith("Bearer ")) {
    const provided = Buffer.from(authHeader.slice(7).trim());
    const expected = Buffer.from(cronSecret);
    if (
      provided.length === expected.length &&
      crypto.timingSafeEqual(provided, expected)
    ) {
      return;
    }
  }

  const user = await getCurrentUser();
  if (user?.role === UserRole.ADMIN) {
    return;
  }

  throw new AppError(
    "UNAUTHORIZED",
    "Cron secret or administrator session is required",
    401,
  );
}

export async function GET(request: NextRequest) {
  try {
    await authorizeCronOrAdmin(request);
    const result = await releaseExpiredReservations();
    return apiSuccess(result, "Expired stock reservations processed");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await authorizeCronOrAdmin(request);
    const result = await releaseExpiredReservations();
    return apiSuccess(result, "Expired stock reservations processed");
  } catch (error) {
    return handleApiError(error);
  }
}

