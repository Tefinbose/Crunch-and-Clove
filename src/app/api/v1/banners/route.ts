import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getLiveActiveStorefrontBanners } from "@/lib/services/banner.service";

export async function GET() {
  try {
    await connection();
    const snapshot = await getLiveActiveStorefrontBanners();
    return apiSuccess(
      {
        banners: snapshot.banners,
        nextTransitionAt: snapshot.nextTransitionAt,
      },
      "Banners loaded successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
