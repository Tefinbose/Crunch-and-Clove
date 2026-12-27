import { InquiryStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminInquiries } from "@/lib/services/inquiry.service";

const VALID_STATUSES = new Set<string>(Object.values(InquiryStatus));

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const rawStatus = sp.get("status");
    const status =
      rawStatus && VALID_STATUSES.has(rawStatus)
        ? (rawStatus as InquiryStatus)
        : "ALL";
    const search = sp.get("q") ?? undefined;
    const page = Number(sp.get("page") || "1") || 1;
    const pageSize = Number(sp.get("pageSize") || "20") || 20;

    const result = await listAdminInquiries({
      status,
      search,
      page,
      pageSize,
    });
    return apiSuccess(
      { items: result.items, summary: result.summary },
      "Contact inquiries loaded",
      200,
      result.meta,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

