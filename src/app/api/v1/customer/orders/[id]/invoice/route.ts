import { NextRequest, NextResponse } from "next/server";
import { AppError, handleApiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { generateOrderDocumentHtml } from "@/lib/services/invoice.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const html = await generateOrderDocumentHtml({
      orderId: id,
      userId: user.id,
      isAdmin: false,
      type: "invoice",
    });

    if (!html) {
      throw new AppError("NOT_FOUND", "Order not found", 404);
    }

    const inline = request.nextUrl.searchParams.get("inline") === "true";
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": inline
          ? "inline"
          : `attachment; filename="invoice-${id}.html"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

