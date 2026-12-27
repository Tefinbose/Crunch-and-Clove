import { prisma } from "@/lib/prisma";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { isCloudinaryConfigured } from "@/lib/storage/cloudinary";
import { isRazorpayConfigured } from "@/lib/payments/config";

export async function GET() {
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    return apiSuccess(
      {
        status: "ok",
        database: "connected",
        integrations: {
          cloudinaryConfigured: isCloudinaryConfigured(),
          razorpayConfigured: isRazorpayConfigured(),
        },
      },
      "Service healthy",
    );
  } catch (error) {
    return handleApiError(error);
  }
}

