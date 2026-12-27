import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export async function checkLoginRateLimit(
  identifier: string,
  ipAddress: string,
) {
  const record = await prisma.loginAttempt.findUnique({
    where: {
      identifier_ipAddress: { identifier, ipAddress },
    },
  });

  if (record?.lockedUntil && record.lockedUntil > new Date()) {
    const retryAfterSeconds = Math.ceil(
      (record.lockedUntil.getTime() - Date.now()) / 1000,
    );
    throw new AppError(
      "RATE_LIMITED",
      `Too many failed login attempts. Try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
      429,
      [{ retryAfterSeconds }],
    );
  }
}

export async function recordFailedLoginAttempt(
  identifier: string,
  ipAddress: string,
) {
  const existing = await prisma.loginAttempt.findUnique({
    where: {
      identifier_ipAddress: { identifier, ipAddress },
    },
  });

  const nextAttempts =
    existing && existing.lockedUntil && existing.lockedUntil <= new Date()
      ? 1
      : (existing?.attempts ?? 0) + 1;

  const lockedUntil =
    nextAttempts >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCK_DURATION_MS)
      : null;

  await prisma.loginAttempt.upsert({
    where: {
      identifier_ipAddress: { identifier, ipAddress },
    },
    update: {
      attempts: nextAttempts,
      lockedUntil,
    },
    create: {
      identifier,
      ipAddress,
      attempts: nextAttempts,
      lockedUntil,
    },
  });
}

export async function clearLoginRateLimit(
  identifier: string,
  ipAddress: string,
) {
  await prisma.loginAttempt.deleteMany({
    where: { identifier, ipAddress },
  });
}

export async function enforcePublicSubmissionRateLimit(
  bucket: string,
  ipAddress: string,
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000,
) {
  const identifier = `public:${bucket}`;
  const now = new Date();
  const existing = await prisma.loginAttempt.findUnique({
    where: {
      identifier_ipAddress: { identifier, ipAddress },
    },
  });

  if (existing?.lockedUntil && existing.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil(
      (existing.lockedUntil.getTime() - now.getTime()) / 1000,
    );
    throw new AppError(
      "RATE_LIMITED",
      `Too many requests. Please try again in ${Math.max(1, Math.ceil(retryAfterSeconds / 60))} minute(s).`,
      429,
      [{ retryAfterSeconds }],
    );
  }

  const windowExpired =
    !existing || now.getTime() - existing.updatedAt.getTime() > windowMs;
  const nextAttempts = windowExpired ? 1 : existing.attempts + 1;
  const lockedUntil =
    nextAttempts > maxAttempts ? new Date(now.getTime() + windowMs) : null;

  await prisma.loginAttempt.upsert({
    where: {
      identifier_ipAddress: { identifier, ipAddress },
    },
    update: {
      attempts: nextAttempts,
      lockedUntil,
    },
    create: {
      identifier,
      ipAddress,
      attempts: nextAttempts,
      lockedUntil,
    },
  });

  if (lockedUntil) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many submissions from your connection. Please wait a few minutes before trying again.",
      429,
    );
  }
}

