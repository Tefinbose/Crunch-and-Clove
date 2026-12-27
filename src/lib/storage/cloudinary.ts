import crypto from "crypto";
import { AppError } from "@/lib/api/response";

export interface ImageStorageProvider {
  readonly name: string;
  isConfigured(): boolean;
  upload(buffer: Buffer, options: { folder?: string; filename?: string }): Promise<{
    url: string;
    publicId?: string;
  }>;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

export const DEFAULT_APPROVED_IMAGE_HOSTS = [
  "images.unsplash.com",
  "res.cloudinary.com",
] as const;

export function getApprovedImageHosts(): Set<string> {
  const extra = (process.env.APPROVED_IMAGE_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_APPROVED_IMAGE_HOSTS, ...extra]);
}

export function isApprovedImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("/images/") &&
    !trimmed.includes("..") &&
    !trimmed.startsWith("//")
  ) {
    return true;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.port !== "") return false;
  if (parsed.username || parsed.password) return false;

  const hostname = parsed.hostname.toLowerCase();
  const approved = getApprovedImageHosts();
  return approved.has(hostname);
}

/**
 * Validates user-supplied image URLs: allows existing local `/images/...` assets
 * and HTTPS URLs exclusively from approved image hosts to prevent unsafe fetches.
 */
export function validateImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!isApprovedImageUrl(trimmed)) {
    throw new AppError(
      "INVALID_IMAGE_URL",
      "Only local /images/ paths or HTTPS URLs from approved image hosts (images.unsplash.com, res.cloudinary.com) are allowed",
      400,
    );
  }
  if (trimmed.startsWith("/images/")) {
    return trimmed;
  }
  return new URL(trimmed).toString();
}

export class CloudinaryStorageProvider implements ImageStorageProvider {
  public readonly name = "cloudinary";

  public isConfigured(): boolean {
    return isCloudinaryConfigured();
  }

  public async upload(
    buffer: Buffer,
    options: { folder?: string; filename?: string } = {},
  ): Promise<{ url: string; publicId?: string }> {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new AppError(
        "STORAGE_NOT_CONFIGURED",
        "Cloudinary credentials are not configured. Use an HTTPS image URL or configure CLOUDINARY_* env variables.",
        503,
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = options.folder ?? "crunch-and-clove";
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash("sha1")
      .update(paramsToSign)
      .digest("hex");

    const form = new FormData();
    const blob = new Blob([new Uint8Array(buffer)]);
    form.append("file", blob, options.filename ?? "upload.jpg");
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: form,
      },
    );

    if (!res.ok) {
      throw new AppError(
        "UPLOAD_FAILED",
        "Cloudinary upload failed. Please verify your Cloudinary credentials.",
        502,
      );
    }

    const json = (await res.json()) as {
      secure_url?: string;
      public_id?: string;
    };

    if (!json.secure_url) {
      throw new AppError("UPLOAD_FAILED", "Cloudinary did not return a URL", 502);
    }

    return {
      url: json.secure_url,
      publicId: json.public_id,
    };
  }
}

export const imageStorage: ImageStorageProvider = new CloudinaryStorageProvider();

