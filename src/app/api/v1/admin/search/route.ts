import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();

    if (q.length < 2) {
      return apiSuccess(
        { products: [], categories: [], orders: [], customers: [] },
        "Enter at least 2 characters to search",
      );
    }

    const [products, categories, orders, customers] = await Promise.all([
      prisma.product.findMany({
        where: {
          OR: [{ name: { contains: q } }, { slug: { contains: q } }],
        },
        take: 5,
        select: { id: true, name: true, slug: true, status: true },
      }),
      prisma.category.findMany({
        where: {
          OR: [{ name: { contains: q } }, { slug: { contains: q } }],
        },
        take: 5,
        select: { id: true, name: true, slug: true },
      }),
      prisma.order.findMany({
        where: {
          OR: [
            { orderNumber: { contains: q } },
            { customerName: { contains: q } },
            { customerEmail: { contains: q } },
          ],
        },
        take: 5,
        select: { id: true, orderNumber: true, customerName: true, status: true },
      }),
      prisma.user.findMany({
        where: {
          role: UserRole.CUSTOMER,
          OR: [{ name: { contains: q } }, { email: { contains: q } }],
        },
        take: 5,
        select: { id: true, name: true, email: true },
      }),
    ]);

    return apiSuccess(
      { products, categories, orders, customers },
      "Global search completed",
    );
  } catch (error) {
    return handleApiError(error);
  }
}

