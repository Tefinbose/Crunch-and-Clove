import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminDashboardMetrics } from "@/lib/services/admin-dashboard.service";
import { dashboardRangeSchema } from "@/lib/validations/auth";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const rawRange = searchParams.get("range") ?? "30d";
    const parsedRange = dashboardRangeSchema.safeParse(rawRange);
    const range = parsedRange.success ? parsedRange.data : "30d";

    const data = await getAdminDashboardMetrics(
      range,
      searchParams.get("start"),
      searchParams.get("end"),
    );

    return apiSuccess(data, "Dashboard metrics retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

