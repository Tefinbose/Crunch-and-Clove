import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  createAdminCoupon,
  listAdminCoupons,
} from "@/lib/services/coupon.service";
import { couponCreateSchema } from "@/lib/validations/coupon";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const search = sp.get("q") ?? undefined;
    const rawStatus = sp.get("status");
    const status =
      rawStatus === "active" ||
      rawStatus === "inactive" ||
      rawStatus === "expired"
        ? rawStatus
        : "all";

    const coupons = await listAdminCoupons({ search, status });
    return apiSuccess({ coupons }, "Coupons loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = couponCreateSchema.parse(body);

    const coupon = await createAdminCoupon(parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ coupon }, "Coupon created successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

