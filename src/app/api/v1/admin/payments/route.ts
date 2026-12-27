import { NextRequest } from "next/server";
import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { isRazorpayConfigured } from "@/lib/payments/config";
import { listAdminPayments } from "@/lib/services/payment.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1") || 1;
    const limit = Number(sp.get("limit") ?? "20") || 20;
    const search = sp.get("q") ?? undefined;

    const rawStatus = sp.get("status") ?? "";
    const status = Object.values(PaymentStatus).includes(
      rawStatus as PaymentStatus,
    )
      ? (rawStatus as PaymentStatus)
      : "";

    const rawProvider = sp.get("provider") ?? "";
    const provider = Object.values(PaymentMethod).includes(
      rawProvider as PaymentMethod,
    )
      ? (rawProvider as PaymentMethod)
      : "";

    const res = await listAdminPayments({
      page,
      limit,
      status,
      provider,
      search,
    });

    return apiSuccess(
      {
        items: res.items,
        summary: res.summary,
        razorpayConfigured: isRazorpayConfigured(),
      },
      "Payments loaded",
      200,
      res.meta,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

