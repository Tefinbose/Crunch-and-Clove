import { prisma } from "@/lib/prisma";

const SENSITIVE_KEYS = new Set([
  "password",
  "currentPassword",
  "newPassword",
  "sessionToken",
  "token",
  "secret",
  "apiSecret",
]);

function redactMetadata(
  obj?: Record<string, unknown>,
): string | null {
  if (!obj) return null;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    clean[k] = SENSITIVE_KEYS.has(k) ? "[REDACTED]" : v;
  }
  return JSON.stringify(clean);
}

export async function logAdminActivity(input: {
  adminId: string;
  action: string;
  resource: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await prisma.adminActivityLog.create({
      data: {
        adminId: input.adminId,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId,
        metadata: redactMetadata(input.metadata),
        ipAddress: input.ipAddress,
      },
    });
  } catch (err) {
    console.error("Failed to record admin activity log:", err);
  }
}

