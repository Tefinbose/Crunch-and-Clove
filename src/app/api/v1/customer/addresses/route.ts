import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import {
  createCustomerAddress,
  listCustomerAddresses,
} from "@/lib/services/customer.service";
import { addressCreateSchema } from "@/lib/validations/customer";

export async function GET() {
  try {
    const user = await requireAuth();
    const addresses = await listCustomerAddresses(user.id);
    return apiSuccess({ addresses }, "Addresses loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const body = await request.json();
    const parsed = addressCreateSchema.parse(body);

    const address = await createCustomerAddress(user.id, parsed);
    return apiSuccess({ address }, "Address added successfully", 201);
  } catch (error) {
    return handleApiError(error);
  }
}

