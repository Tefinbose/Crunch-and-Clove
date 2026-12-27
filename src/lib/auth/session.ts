import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";

export const SESSION_COOKIE_NAME = "cc_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type SafeAuthUser = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
};

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET environment variable must be set (minimum 32 characters).",
    );
  }
  return secret;
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function signToken(rawToken: string): string {
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(rawToken)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return rawToken;
}

export async function createUserSession(userId: string) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expires = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      sessionToken: tokenHash,
      userId,
      expires,
    },
  });

  const signed = signToken(rawToken);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });

  return expires;
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (cookieValue) {
    try {
      const rawToken = verifySignedToken(cookieValue);
      if (rawToken) {
        await prisma.session.deleteMany({
          where: { sessionToken: hashToken(rawToken) },
        });
      }
    } catch {
      // Ignore cleanup errors on logout
    }
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SafeAuthUser | null> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!cookieValue) return null;

  let rawToken: string | null = null;
  try {
    rawToken = verifySignedToken(cookieValue);
  } catch {
    return null;
  }
  if (!rawToken) return null;

  const session = await prisma.session.findUnique({
    where: { sessionToken: hashToken(rawToken) },
    select: {
      expires: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session || session.expires <= new Date() || !session.user.isActive) {
    return null;
  }

  return session.user;
}

export async function requireAuth(): Promise<SafeAuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("UNAUTHORIZED", "Authentication required", 401);
  }
  return user;
}

export async function requireAdmin(): Promise<SafeAuthUser> {
  const user = await requireAuth();
  if (user.role !== UserRole.ADMIN) {
    throw new AppError("FORBIDDEN", "Administrator access required", 403);
  }
  return user;
}

export async function requireAdminPage(): Promise<SafeAuthUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== UserRole.ADMIN) {
    redirect("/admin/login");
  }
  return user;
}

