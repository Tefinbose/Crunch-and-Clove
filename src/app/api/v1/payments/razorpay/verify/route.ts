import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyAndCaptureRazorpayPayment } from "@/lib/services/payment.service";
import { razorpayVerifySchema } from "@/lib/validations/checkout";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = razorpayVerifySchema.parse(body);

    const result = await verifyAndCaptureRazorpayPayment({
      orderId: parsed.orderId,
      razorpayOrderId: parsed.razorpayOrderId,
      razorpayPaymentId: parsed.razorpayPaymentId,
      razorpaySignature: parsed.razorpaySignature,
      userId: user?.id ?? null,
      receiptToken: parsed.receiptToken ?? null,
    });

    return apiSuccess(result, "Payment verified successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

