import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { getCurrentUser } from "@/lib/auth/session";
import { submitPublicInquiry } from "@/lib/services/inquiry.service";
import { contactSubmitSchema } from "@/lib/validations/content";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const parsed = contactSubmitSchema.parse(body);
    const user = await getCurrentUser();
    const ipAddress = getClientIp(request) || "unknown";

    const inquiry = await submitPublicInquiry(parsed, ipAddress, user?.id);
    return apiSuccess(
      { inquiry },
      "Thank you for reaching out. Your inquiry has been received by our team.",
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

