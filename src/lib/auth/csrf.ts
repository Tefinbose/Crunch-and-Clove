import { AppError } from "@/lib/api/response";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Validates same-origin browser requests for state-changing endpoints
 * to mitigate Cross-Site Request Forgery while allowing direct API clients
 * (e.g., Postman or curl) that do not send browser Fetch metadata/Origin.
 */
export function assertSameOrigin(request: Request) {
  if (SAFE_METHODS.has(request.method.toUpperCase())) return;

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite === "cross-site") {
    throw new AppError("CSRF_FORBIDDEN", "Cross-site request blocked", 403);
  }

  const origin = request.headers.get("origin");
  if (!origin) return;

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  try {
    const originHost = new URL(origin).host;
    const configuredAppHost = process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).host
      : null;

    if (
      (host && originHost === host) ||
      (configuredAppHost && originHost === configuredAppHost)
    ) {
      return;
    }
  } catch {
    throw new AppError("CSRF_FORBIDDEN", "Invalid request origin", 403);
  }

  throw new AppError("CSRF_FORBIDDEN", "Origin mismatch blocked", 403);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

