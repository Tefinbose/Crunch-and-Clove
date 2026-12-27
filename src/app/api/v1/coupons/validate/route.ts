import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/session";
import { validateCouponOnServer } from "@/lib/services/coupon.service";
import { couponValidateSchema } from "@/lib/validations/coupon";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = couponValidateSchema.parse(body);

    const result = await validateCouponOnServer({
      code: parsed.code,
      userId: user?.id ?? null,
      guestItems: parsed.items,
    });

    return apiSuccess(result, `Coupon ${result.coupon.code} applied`);
  } catch (error) {
    return handleApiError(error);
  }
}

