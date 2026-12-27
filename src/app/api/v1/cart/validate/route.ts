import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { validateGuestCartItems } from "@/lib/services/cart.service";
import { cartValidateSchema } from "@/lib/validations/cart";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = cartValidateSchema.parse(body);
    const cart = await validateGuestCartItems(parsed.items);
    return apiSuccess({ cart }, "Cart validated against live catalog");
  } catch (error) {
    return handleApiError(error);
  }
}

