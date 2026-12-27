import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentUser } from "@/lib/auth/session";
import { createCheckoutOrder } from "@/lib/services/checkout.service";
import { checkoutCreateOrderSchema } from "@/lib/validations/checkout";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = checkoutCreateOrderSchema.parse(body);

    const result = await createCheckoutOrder({
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      input: parsed,
    });

    return apiSuccess(
      result,
      result.idempotentReplay
        ? "Existing order returned"
        : "Order created successfully",
      result.idempotentReplay ? 200 : 201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

