import { NextRequest, NextResponse } from "next/server";
import { AppError, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { generateOrderDocumentHtml } from "@/lib/services/invoice.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const type =
      request.nextUrl.searchParams.get("type") === "packing-slip"
        ? "packing-slip"
        : "invoice";

    const html = await generateOrderDocumentHtml({
      orderId: id,
      isAdmin: true,
      type,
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
          : `attachment; filename="${type}-${id}.html"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

