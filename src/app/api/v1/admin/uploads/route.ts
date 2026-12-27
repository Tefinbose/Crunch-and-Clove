import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { logAdminActivity } from "@/lib/services/activity.service";
import {
  imageStorage,
  isCloudinaryConfigured,
  validateImageUrl,
} from "@/lib/storage/cloudinary";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function GET() {
  try {
    await requireAdmin();
    return apiSuccess(
      {
        cloudinaryConfigured: isCloudinaryConfigured(),
        provider: imageStorage.name,
      },
      "Upload status loaded",
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();

    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { url?: string };
      if (!body.url) {
        throw new AppError("VALIDATION_ERROR", "Image URL is required", 422);
      }
      const validated = validateImageUrl(body.url);
      return apiSuccess(
        { url: validated, source: "external-url" },
        "Image URL validated",
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const folder =
      typeof folderRaw === "string" && /^[a-z0-9/_-]+$/i.test(folderRaw)
        ? folderRaw
        : "crunch-and-clove/products";

    if (!(file instanceof File)) {
      throw new AppError("VALIDATION_ERROR", "Image file is required", 422);
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new AppError(
        "INVALID_FILE_TYPE",
        "Only JPEG, PNG, WebP, or AVIF images are supported",
        422,
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new AppError(
        "FILE_TOO_LARGE",
        "Image must be 5 MB or smaller",
        422,
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const uploaded = await imageStorage.upload(Buffer.from(arrayBuffer), {
      folder,
      filename: file.name,
    });

    await logAdminActivity({
      adminId: admin.id,
      action: "IMAGE_UPLOADED",
      resource: "Media",
      metadata: {
        provider: imageStorage.name,
        folder,
        publicId: uploaded.publicId ?? null,
      },
      ipAddress: getClientIp(request),
    });

    return apiSuccess(
      { url: uploaded.url, publicId: uploaded.publicId ?? null },
      "Image uploaded successfully",
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

