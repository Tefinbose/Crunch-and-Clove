import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/session";
import { getCheckoutReceiptOrder } from "@/lib/services/order.service";

export async function GET(request: NextRequest) {
  try {
    const orderNumber = request.nextUrl.searchParams.get("orderNumber");
    const token = request.nextUrl.searchParams.get("token");
    if (!orderNumber) {
      throw new AppError("VALIDATION_ERROR", "orderNumber is required", 422);
    }

    const user = await getCurrentUser();
    const order = await getCheckoutReceiptOrder({
      orderNumber,
      userId: user?.id ?? null,
      token,
    });

    return apiSuccess({ order }, "Order receipt loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

