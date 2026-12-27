import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export class AppError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: unknown[];

  constructor(
    code: string,
    message: string,
    status = 400,
    details?: unknown[],
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function apiSuccess<T>(
  data: T,
  message = "Operation completed successfully",
  status = 200,
  meta?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
      ...(meta ? { meta } : {}),
    },
    { status },
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details: unknown[] = [],
) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: {
        code,
        details,
      },
    },
    { status },
  );
}

export function handleApiError(error: unknown) {
  unstable_rethrow(error);

  if (error instanceof AppError) {
    return apiError(
      error.code,
      error.message,
      error.status,
      error.details ?? [],
    );
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return apiError("VALIDATION_ERROR", "Invalid request data", 422, details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return apiError("CONFLICT", "A record with this unique value already exists", 409);
    }
    if (error.code === "P2025") {
      return apiError("NOT_FOUND", "Requested record was not found", 404);
    }
  }

  console.error("Unhandled API error:", error);
  return apiError(
    "INTERNAL_ERROR",
    "An unexpected server error occurred",
    500,
  );
}

