import { NextRequest, NextResponse } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { dashboardRangeSchema } from "@/lib/validations/auth";
import {
  generateAdminReport,
  reportToCsv,
  type ReportType,
} from "@/lib/services/report.service";

const REPORT_TYPES = new Set<ReportType>([
  "sales",
  "products",
  "inventory",
  "customers",
  "payments",
  "coupons",
]);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const rawType = (sp.get("type") ?? "sales") as ReportType;
    const type: ReportType = REPORT_TYPES.has(rawType) ? rawType : "sales";

    const parsedRange = dashboardRangeSchema.safeParse(sp.get("range") ?? "30d");
    const range = parsedRange.success ? parsedRange.data : "30d";
    const start = sp.get("start");
    const end = sp.get("end");

    const report = await generateAdminReport({ type, range, start, end });

    if (sp.get("export") === "csv") {
      const csv = reportToCsv(report);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="crunch-and-clove-${type}-report-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return apiSuccess(report, "Report generated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

