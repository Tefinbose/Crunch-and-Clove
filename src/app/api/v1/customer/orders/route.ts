import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { listCustomerOrders } from "@/lib/services/customer.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const orders = await listCustomerOrders(user.id);
    return apiSuccess({ orders }, "Orders loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

