import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentUser } from "@/lib/auth/session";
import { initiateRazorpayForOrder } from "@/lib/services/payment.service";
import { razorpayCreateOrderSchema } from "@/lib/validations/checkout";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = razorpayCreateOrderSchema.parse(body);

    const gateway = await initiateRazorpayForOrder({
      orderId: parsed.orderId,
      userId: user?.id ?? null,
      receiptToken: parsed.receiptToken ?? null,
    });

    return apiSuccess({ gateway }, "Razorpay order created");
  } catch (error) {
    return handleApiError(error);
  }
}

