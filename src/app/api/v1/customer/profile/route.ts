import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import {
  changeCustomerPassword,
  getCustomerProfile,
  updateCustomerProfile,
} from "@/lib/services/customer.service";
import {
  customerPasswordChangeSchema,
  customerProfileUpdateSchema,
} from "@/lib/validations/customer";

export async function GET() {
  try {
    const user = await requireAuth();
    const profile = await getCustomerProfile(user.id);
    return apiSuccess({ profile }, "Profile loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const body = await request.json();

    if (body?.action === "password") {
      const parsed = customerPasswordChangeSchema.parse(body);
      await changeCustomerPassword(user.id, parsed);
      return apiSuccess({ passwordChanged: true }, "Password updated successfully");
    }

    const parsed = customerProfileUpdateSchema.parse(body);
    const profile = await updateCustomerProfile(user.id, parsed);
    return apiSuccess({ profile }, "Profile updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

