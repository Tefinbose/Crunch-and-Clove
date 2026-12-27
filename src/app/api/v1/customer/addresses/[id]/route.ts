import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import {
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@/lib/services/customer.service";
import { addressUpdateSchema } from "@/lib/validations/customer";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = addressUpdateSchema.parse(body);

    const address = await updateCustomerAddress(user.id, id, parsed);
    return apiSuccess({ address }, "Address updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { id } = await context.params;

    await deleteCustomerAddress(user.id, id);
    return apiSuccess({ deletedId: id }, "Address deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

