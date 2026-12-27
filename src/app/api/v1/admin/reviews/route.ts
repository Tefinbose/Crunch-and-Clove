import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminReviews } from "@/lib/services/review.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const rawStatus = sp.get("status");
    const status =
      rawStatus === "pending" || rawStatus === "approved" ? rawStatus : "all";
    const ratingParam = Number(sp.get("rating") || "0");
    const rating =
      Number.isInteger(ratingParam) && ratingParam >= 1 && ratingParam <= 5
        ? ratingParam
        : undefined;
    const search = sp.get("q") ?? undefined;
    const page = Number(sp.get("page") || "1") || 1;
    const pageSize = Number(sp.get("pageSize") || "20") || 20;

    const result = await listAdminReviews({
      status,
      rating,
      search,
      page,
      pageSize,
    });
    return apiSuccess(
      { items: result.items, summary: result.summary },
      "Reviews loaded",
      200,
      result.meta,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

