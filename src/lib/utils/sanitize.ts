/**
 * Server-side text and link sanitization helpers for storefront CMS content,
 * user reviews, contact inquiries, and homepage copy.
 */

export function sanitizePlainText(input: string): string {
  return input
    // Remove script/style blocks entirely before stripping remaining tags
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    // Strip any HTML tags
    .replace(/<[^>]+>/g, "")
    // Neutralize inline JS protocols if pasted as plain strings
    .replace(/\b(?:javascript|vbscript|data)\s*:/gi, "")
    // Normalize CRLF -> LF and strip ASCII control chars (except \n and \t)
    .replace(/\r\n/g, "\n")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim();
}

export function isValidSafeLink(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  // Internal route path (starts with single "/", not "//")
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return !/[\s<>"'`]/.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sanitizeSafeLink(value: string | null | undefined, fallback = "/shop"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return isValidSafeLink(trimmed) ? trimmed : fallback;
}

export function isValidHexColor(value: string): boolean {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

