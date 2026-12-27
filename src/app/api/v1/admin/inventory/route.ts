import { NextRequest } from "next/server";
import { InventoryMovementType } from "@prisma/client";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import {
  listAdminInventory,
  listInventoryMovements,
} from "@/lib/services/inventory.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const tab = sp.get("tab") === "movements" ? "movements" : "stock";
    const page = Number(sp.get("page") ?? "1") || 1;
    const limit = Number(sp.get("limit") ?? "20") || 20;
    const search = sp.get("q") ?? undefined;

    if (tab === "movements") {
      const variantId = sp.get("variantId") ?? undefined;
      const rawType = sp.get("type");
      const type =
        rawType === "STOCK_IN" ||
        rawType === "STOCK_OUT" ||
        rawType === "ADJUSTMENT" ||
        rawType === "RETURN" ||
        rawType === "ORDER"
          ? (rawType as InventoryMovementType)
          : "";

      const res = await listInventoryMovements({
        page,
        limit,
        variantId,
        type,
        search,
      });
      return apiSuccess({ items: res.items }, "Inventory movements loaded", 200, res.meta);
    }

    const rawStock = sp.get("stockStatus");
    const stockStatus =
      rawStock === "healthy" || rawStock === "low" || rawStock === "out"
        ? rawStock
        : "all";
    const categoryId = sp.get("categoryId") ?? undefined;

    const res = await listAdminInventory({
      page,
      limit,
      search,
      stockStatus,
      categoryId,
    });

    return apiSuccess(
      { items: res.items, summary: res.summary },
      "Inventory loaded",
      200,
      res.meta,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

