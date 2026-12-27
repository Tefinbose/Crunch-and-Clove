import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { unsubscribeNewsletter } from "@/lib/services/newsletter.service";
import { newsletterUnsubscribeSchema } from "@/lib/validations/content";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const parsed = newsletterUnsubscribeSchema.parse(body);

    const subscriber = await unsubscribeNewsletter(parsed.email);
    return apiSuccess(
      { subscriber },
      "You have been unsubscribed from Crunch & Clove updates.",
    );
  } catch (error) {
    return handleApiError(error);
  }
}

