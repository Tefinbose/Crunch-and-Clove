import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { handleRazorpayWebhook } from "@/lib/services/payment.service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    const result = await handleRazorpayWebhook(rawBody, signature);
    return apiSuccess(result, "Webhook processed");
  } catch (error) {
    return handleApiError(error);
  }
}

