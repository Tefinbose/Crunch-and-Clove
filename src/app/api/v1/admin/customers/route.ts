import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminCustomers } from "@/lib/services/admin-customer.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1") || 1;
    const limit = Number(sp.get("limit") ?? "20") || 20;
    const search = sp.get("q") ?? undefined;
    const rawStatus = sp.get("status");
    const status =
      rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

    const result = await listAdminCustomers({ page, limit, search, status });
    return apiSuccess({ items: result.items }, "Customers loaded", 200, result.meta);
  } catch (error) {
    return handleApiError(error);
  }
}

