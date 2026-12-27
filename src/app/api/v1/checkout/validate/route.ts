import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/session";
import { validateCheckoutQuote } from "@/lib/services/checkout.service";
import { checkoutValidateSchema } from "@/lib/validations/checkout";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = checkoutValidateSchema.parse(body);

    const quote = await validateCheckoutQuote({
      userId: user?.id ?? null,
      guestItems: parsed.items,
      couponCode: parsed.couponCode,
    });

    return apiSuccess({ quote }, "Checkout summary validated");
  } catch (error) {
    return handleApiError(error);
  }
}

