import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { subscribeNewsletter } from "@/lib/services/newsletter.service";
import { newsletterSubscribeSchema } from "@/lib/validations/content";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const parsed = newsletterSubscribeSchema.parse(body);
    const ipAddress = getClientIp(request) || "unknown";

    const result = await subscribeNewsletter(parsed, ipAddress);
    return apiSuccess(
      { subscriber: result },
      result.alreadySubscribed
        ? "This email is already subscribed to Crunch & Clove updates."
        : "Subscribed successfully to Crunch & Clove updates.",
      result.alreadySubscribed ? 200 : 201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

