import { NewsletterStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import {
  exportSubscribersCsv,
  listAdminSubscribers,
} from "@/lib/services/newsletter.service";

const VALID_STATUSES = new Set<string>(Object.values(NewsletterStatus));

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const rawStatus = sp.get("status");
    const status =
      rawStatus && VALID_STATUSES.has(rawStatus)
        ? (rawStatus as NewsletterStatus)
        : "ALL";
    const search = sp.get("q") ?? undefined;

    if (sp.get("export") === "csv") {
      const csv = await exportSubscribersCsv({ status, search });
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="crunch-and-clove-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const page = Number(sp.get("page") || "1") || 1;
    const pageSize = Number(sp.get("pageSize") || "25") || 25;

    const result = await listAdminSubscribers({
      status,
      search,
      page,
      pageSize,
    });
    return apiSuccess(
      { items: result.items, summary: result.summary },
      "Newsletter subscribers loaded",
      200,
      result.meta,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

