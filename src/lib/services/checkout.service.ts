import crypto from "crypto";
import {
  CouponType,
  InventoryMovementType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ProductStatus,
  ReservationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { createOrderReceiptToken } from "@/lib/auth/receipt-token";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import { resolvePaymentCapabilities } from "@/lib/payments/config";
import { validateCouponOnServer } from "@/lib/services/coupon.service";
import { releaseExpiredReservations } from "@/lib/services/reservation.service";

export type StoreCheckoutConfig = {
  currency: string;
  taxLabel: string;
  codEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  razorpayConfigured: boolean;
  shippingCharge: number;
  freeShippingThreshold: number;
  minOrderValue: number;
  taxPercentage: number;
  orderCancellationEnabled: boolean;
  orderCancellationWindowHours: number;
  maintenanceMode: boolean;
};

export async function getStoreCheckoutConfig(): Promise<StoreCheckoutConfig> {
  const rows = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "currency",
          "tax_label",
          "cod_enabled",
          "online_payments_enabled",
          "shipping_charge",
          "free_shipping_threshold",
          "min_order_value",
          "tax_percentage",
          "order_cancellation_enabled",
          "order_cancellation_window_hours",
          "maintenance_mode",
        ],
      },
    },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const capabilities = resolvePaymentCapabilities(map);

  const toNum = (key: string) => {
    const parsed = Number(map[key] ?? "0");
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };

  return {
    currency: map["currency"]?.trim() || "INR",
    taxLabel: map["tax_label"]?.trim() || "GST",
    codEnabled: capabilities.codEnabled,
    onlinePaymentsEnabled: capabilities.onlinePaymentsEnabled,
    razorpayConfigured: capabilities.razorpayConfigured,
    shippingCharge: toNum("shipping_charge"),
    freeShippingThreshold: toNum("free_shipping_threshold"),
    minOrderValue: toNum("min_order_value"),
    taxPercentage: toNum("tax_percentage"),
    orderCancellationEnabled:
      map["order_cancellation_enabled"] === undefined
        ? true
        : map["order_cancellation_enabled"] === "true",
    orderCancellationWindowHours: Math.floor(
      toNum("order_cancellation_window_hours"),
    ),
    maintenanceMode: map["maintenance_mode"] === "true",
  };
}

function calculateOrderTotals(params: {
  subtotal: number;
  discountAmount: number;
  couponFreeShipping: boolean;
  config: StoreCheckoutConfig;
}) {
  const taxableBase = Math.max(0, params.subtotal - params.discountAmount);
  const qualifiesFreeThreshold =
    params.config.freeShippingThreshold > 0 &&
    params.subtotal >= params.config.freeShippingThreshold;

  const shippingAmount =
    params.couponFreeShipping || qualifiesFreeThreshold
      ? 0
      : params.config.shippingCharge;

  const taxAmount =
    params.config.taxPercentage > 0
      ? Number(((taxableBase * params.config.taxPercentage) / 100).toFixed(2))
      : 0;

  const total = Number(
    Math.max(0, taxableBase + shippingAmount + taxAmount).toFixed(2),
  );

  return {
    subtotal: Number(params.subtotal.toFixed(2)),
    discountAmount: Number(params.discountAmount.toFixed(2)),
    shippingAmount: Number(shippingAmount.toFixed(2)),
    taxAmount,
    total,
  };
}

export async function validateCheckoutQuote(params: {
  userId?: string | null;
  guestItems?: { variantId?: string; sku?: string; quantity: number }[];
  couponCode?: string | null;
}) {
  await releaseExpiredReservations();
  const config = await getStoreCheckoutConfig();

  if (config.maintenanceMode) {
    throw new AppError(
      "STORE_MAINTENANCE",
      "Checkout is temporarily paused for store maintenance.",
      503,
    );
  }

  const lines: {
    variantId: string;
    productId: string;
    categoryId: string;
    productName: string;
    sku: string;
    weightGrams: number;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    stock: number;
  }[] = [];

  if (params.userId) {
    const cart = await prisma.cart.findFirst({
      where: { userId: params.userId },
      include: {
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            variant: {
              include: {
                product: {
                  include: { category: { select: { id: true, isActive: true } } },
                },
              },
            },
          },
        },
      },
    });

    for (const row of cart?.items ?? []) {
      const v = row.variant;
      if (
        v.product.status !== ProductStatus.ACTIVE ||
        !v.product.category.isActive ||
        !v.isActive ||
        v.price === null ||
        Number(v.price) <= 0
      ) {
        throw new AppError(
          "ITEM_UNAVAILABLE",
          `${v.product.name} (${v.weightGrams} g) is no longer available or priced for purchase.`,
          422,
        );
      }
      if (v.stock < row.quantity) {
        throw new AppError(
          "INSUFFICIENT_STOCK",
          `Only ${v.stock} unit(s) available for ${v.product.name} (${v.weightGrams} g).`,
          422,
        );
      }
      const unitPrice = Number(v.price);
      lines.push({
        variantId: v.id,
        productId: v.product.id,
        categoryId: v.product.categoryId,
        productName: v.product.name,
        sku: v.sku,
        weightGrams: v.weightGrams,
        unitPrice,
        quantity: row.quantity,
        lineTotal: Number((unitPrice * row.quantity).toFixed(2)),
        stock: v.stock,
      });
    }
  } else if (params.guestItems && params.guestItems.length > 0) {
    for (const entry of params.guestItems) {
      const v = await prisma.productVariant.findFirst({
        where: entry.variantId ? { id: entry.variantId } : { sku: entry.sku },
        include: {
          product: {
            include: { category: { select: { id: true, isActive: true } } },
          },
        },
      });
      if (
        !v ||
        v.product.status !== ProductStatus.ACTIVE ||
        !v.product.category.isActive ||
        !v.isActive ||
        v.price === null ||
        Number(v.price) <= 0
      ) {
        throw new AppError(
          "ITEM_UNAVAILABLE",
          `Item ${entry.sku ?? entry.variantId ?? ""} is unavailable or unpriced.`,
          422,
        );
      }
      if (v.stock < entry.quantity) {
        throw new AppError(
          "INSUFFICIENT_STOCK",
          `Only ${v.stock} unit(s) available for ${v.product.name} (${v.weightGrams} g).`,
          422,
        );
      }
      const unitPrice = Number(v.price);
      lines.push({
        variantId: v.id,
        productId: v.product.id,
        categoryId: v.product.categoryId,
        productName: v.product.name,
        sku: v.sku,
        weightGrams: v.weightGrams,
        unitPrice,
        quantity: entry.quantity,
        lineTotal: Number((unitPrice * entry.quantity).toFixed(2)),
        stock: v.stock,
      });
    }
  }

  if (lines.length === 0) {
    throw new AppError("EMPTY_CART", "Your shopping bag is empty.", 422);
  }

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  if (config.minOrderValue > 0 && subtotal < config.minOrderValue) {
    throw new AppError(
      "MIN_ORDER_NOT_MET",
      `Minimum order value is ₹${config.minOrderValue}.`,
      422,
    );
  }

  let couponResult: Awaited<ReturnType<typeof validateCouponOnServer>> | null =
    null;
  if (params.couponCode) {
    couponResult = await validateCouponOnServer({
      code: params.couponCode,
      userId: params.userId,
      guestItems: params.guestItems,
    });
  }

  const totals = calculateOrderTotals({
    subtotal,
    discountAmount: couponResult?.discountAmount ?? 0,
    couponFreeShipping: couponResult?.coupon.freeShipping ?? false,
    config,
  });

  return {
    items: lines,
    coupon: couponResult?.coupon ?? null,
    totals,
    paymentCapabilities: {
      codEnabled: config.codEnabled,
      onlinePaymentsEnabled: config.onlinePaymentsEnabled,
      razorpayConfigured: config.razorpayConfigured,
    },
  };
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CC-${y}${m}${d}-${rand}`;
}

export async function createCheckoutOrder(params: {
  userId?: string | null;
  userEmail?: string | null;
  input: {
    addressId?: string;
    address?: {
      fullName: string;
      email?: string | null;
      phone: string;
      addressLine1: string;
      addressLine2?: string | null;
      landmark?: string | null;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    };
    saveAddress?: boolean;
    couponCode?: string | null;
    paymentMethod: typeof PaymentMethod.COD | typeof PaymentMethod.RAZORPAY;
    notes?: string | null;
    idempotencyKey: string;
    items?: { variantId?: string; sku?: string; quantity: number }[];
  };
}) {
  await releaseExpiredReservations();
  const config = await getStoreCheckoutConfig();

  if (config.maintenanceMode) {
    throw new AppError(
      "STORE_MAINTENANCE",
      "Store checkout is temporarily paused for maintenance.",
      503,
    );
  }

  if (params.input.paymentMethod === PaymentMethod.COD && !config.codEnabled) {
    throw new AppError(
      "PAYMENT_METHOD_DISABLED",
      "Cash on Delivery is currently disabled.",
      422,
    );
  }

  if (
    params.input.paymentMethod === PaymentMethod.RAZORPAY &&
    !config.onlinePaymentsEnabled
  ) {
    throw new AppError(
      "RAZORPAY_DISABLED",
      "Online payments via Razorpay are disabled until credentials are configured.",
      503,
    );
  }

  const idemToken = `IDEM:${params.input.idempotencyKey}`;

  // Fast idempotency check before entering transaction
  const existingPayment = await prisma.payment.findFirst({
    where: {
      OR: [
        { providerOrderId: idemToken },
        { transactionReference: idemToken },
      ],
    },
    include: {
      order: {
        include: { items: true, payments: true },
      },
    },
  });

  if (existingPayment?.order) {
    return {
      order: {
        id: existingPayment.order.id,
        orderNumber: existingPayment.order.orderNumber,
        status: existingPayment.order.status,
        total: Number(existingPayment.order.total),
        paymentMethod: existingPayment.provider,
        paymentStatus: existingPayment.status,
      },
      receiptToken: createOrderReceiptToken(existingPayment.order.orderNumber),
      idempotentReplay: true,
    };
  }

  let createdResult: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    total: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
  };

  try {
    createdResult = await prisma.$transaction(async (tx) => {
      // 1. Resolve delivery address inside transaction
      let resolvedAddress: {
        fullName: string;
        email: string | null;
        phone: string;
        addressLine1: string;
        addressLine2: string | null;
        city: string;
        state: string;
        postalCode: string;
        country: string;
      };

      if (params.input.addressId) {
        if (!params.userId) {
          throw new AppError("UNAUTHORIZED", "Sign in to use saved addresses", 401);
        }
        const saved = await tx.address.findFirst({
          where: { id: params.input.addressId, userId: params.userId },
        });
        if (!saved) {
          throw new AppError("NOT_FOUND", "Selected delivery address was not found", 404);
        }
        resolvedAddress = {
          fullName: saved.fullName,
          email: params.userEmail ?? null,
          phone: saved.phone,
          addressLine1: saved.addressLine1,
          addressLine2: saved.addressLine2,
          city: saved.city,
          state: saved.state,
          postalCode: saved.postalCode,
          country: saved.country,
        };
      } else if (params.input.address) {
        const a = params.input.address;
        resolvedAddress = {
          fullName: a.fullName,
          email: a.email || params.userEmail || null,
          phone: a.phone,
          addressLine1: a.addressLine1,
          addressLine2: a.addressLine2 ?? null,
          city: a.city,
          state: a.state,
          postalCode: a.postalCode,
          country: a.country || "India",
        };

        if (params.userId && params.input.saveAddress) {
          const existingCount = await tx.address.count({
            where: { userId: params.userId },
          });
          await tx.address.create({
            data: {
              userId: params.userId,
              fullName: a.fullName,
              phone: a.phone,
              addressLine1: a.addressLine1,
              addressLine2: a.addressLine2 ?? null,
              landmark: a.landmark ?? null,
              city: a.city,
              state: a.state,
              postalCode: a.postalCode,
              country: a.country || "India",
              isDefault: existingCount === 0,
            },
          });
        }
      } else {
        throw new AppError("VALIDATION_ERROR", "Delivery address is required", 422);
      }

      // 2. Load requested items strictly from DB or fallback guest list & verify availability
      const rawRequested: { variantId: string; quantity: number }[] = [];

      if (params.userId) {
        const cart = await tx.cart.findFirst({
          where: { userId: params.userId },
          include: { items: { orderBy: { createdAt: "asc" } } },
        });
        for (const item of cart?.items ?? []) {
          rawRequested.push({ variantId: item.variantId, quantity: item.quantity });
        }
      } else if (params.input.items && params.input.items.length > 0) {
        const deduped = new Map<string, number>();
        for (const line of params.input.items) {
          const v = await tx.productVariant.findFirst({
            where: line.variantId ? { id: line.variantId } : { sku: line.sku },
            select: { id: true },
          });
          if (!v) {
            throw new AppError(
              "ITEM_UNAVAILABLE",
              `Item ${line.sku ?? line.variantId ?? ""} is no longer available.`,
              422,
            );
          }
          deduped.set(v.id, (deduped.get(v.id) ?? 0) + line.quantity);
        }
        for (const [variantId, quantity] of deduped.entries()) {
          rawRequested.push({ variantId, quantity });
        }
      }

      if (rawRequested.length === 0) {
        throw new AppError("EMPTY_CART", "Your shopping bag is empty.", 422);
      }

      const orderNumber = generateOrderNumber();
      const orderLines: {
        variantId: string;
        productId: string;
        categoryId: string;
        productName: string;
        sku: string;
        weightGrams: number;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        previousStock: number;
      }[] = [];

      for (const req of rawRequested) {
        const variant = await tx.productVariant.findUnique({
          where: { id: req.variantId },
          include: {
            product: {
              include: { category: { select: { id: true, isActive: true } } },
            },
          },
        });

        if (
          !variant ||
          variant.product.status !== ProductStatus.ACTIVE ||
          !variant.product.category.isActive ||
          !variant.isActive ||
          variant.price === null ||
          Number(variant.price) <= 0
        ) {
          throw new AppError(
            "ITEM_UNAVAILABLE",
            `${variant?.product.name ?? "Selected item"} is unavailable or has no valid pricing.`,
            422,
          );
        }

        // Atomic stock deduction preventing concurrent overselling
        const deducted = await tx.productVariant.updateMany({
          where: { id: variant.id, stock: { gte: req.quantity } },
          data: { stock: { decrement: req.quantity } },
        });
        if (deducted.count !== 1) {
          throw new AppError(
            "INSUFFICIENT_STOCK",
            `Insufficient stock for ${variant.product.name} (${variant.weightGrams} g).`,
            422,
          );
        }

        const unitPrice = Number(variant.price);
        orderLines.push({
          variantId: variant.id,
          productId: variant.product.id,
          categoryId: variant.product.categoryId,
          productName: variant.product.name,
          sku: variant.sku,
          weightGrams: variant.weightGrams,
          quantity: req.quantity,
          unitPrice,
          totalPrice: Number((unitPrice * req.quantity).toFixed(2)),
          previousStock: variant.stock,
        });
      }

      const subtotal = orderLines.reduce((sum, l) => sum + l.totalPrice, 0);
      if (config.minOrderValue > 0 && subtotal < config.minOrderValue) {
        throw new AppError(
          "MIN_ORDER_NOT_MET",
          `Minimum order value is ₹${config.minOrderValue}.`,
          422,
        );
      }

      // 3. Re-validate & atomically reserve/record coupon inside transaction
      let discountAmount = 0;
      let couponFreeShipping = false;
      let appliedCouponId: string | null = null;

      if (params.input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: params.input.couponCode.toUpperCase() },
        });
        const now = new Date();
        if (
          !coupon ||
          !coupon.isActive ||
          (coupon.startsAt && coupon.startsAt > now) ||
          (coupon.expiresAt && coupon.expiresAt <= now)
        ) {
          throw new AppError("INVALID_COUPON", "Coupon is invalid or expired.", 422);
        }

        if (params.userId && coupon.perCustomerLimit !== null) {
          const userUses = await tx.couponRedemption.count({
            where: { couponId: coupon.id, userId: params.userId },
          });
          if (userUses >= coupon.perCustomerLimit) {
            throw new AppError(
              "COUPON_CUSTOMER_LIMIT_REACHED",
              "Coupon customer usage limit exceeded.",
              422,
            );
          }
        }

        const minOrd =
          coupon.minOrderAmount !== null ? Number(coupon.minOrderAmount) : null;
        if (minOrd !== null && subtotal < minOrd) {
          throw new AppError(
            "COUPON_MIN_ORDER_NOT_MET",
            `Minimum order value of ₹${minOrd} required for coupon.`,
            422,
          );
        }

        const parseArr = (raw: string | null) => {
          if (!raw) return [] as string[];
          try {
            const p = JSON.parse(raw);
            return Array.isArray(p) ? p.filter((x) => typeof x === "string") : [];
          } catch {
            return [];
          }
        };
        const allowedProducts = parseArr(coupon.applicableProductIds);
        const allowedCategories = parseArr(coupon.applicableCategoryIds);
        const hasRestriction =
          allowedProducts.length > 0 || allowedCategories.length > 0;
        const eligibleSubtotal = hasRestriction
          ? orderLines
              .filter(
                (l) =>
                  allowedProducts.includes(l.productId) ||
                  allowedCategories.includes(l.categoryId),
              )
              .reduce((s, l) => s + l.totalPrice, 0)
          : subtotal;

        if (eligibleSubtotal <= 0) {
          throw new AppError(
            "COUPON_NOT_APPLICABLE",
            "Coupon does not apply to selected products.",
            422,
          );
        }

        const val = Number(coupon.value);
        if (coupon.type === CouponType.PERCENTAGE) {
          discountAmount = Number(((eligibleSubtotal * val) / 100).toFixed(2));
          if (coupon.maxDiscount !== null) {
            discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
          }
        } else {
          discountAmount = Math.min(val, eligibleSubtotal);
        }
        discountAmount = Math.max(
          0,
          Math.min(Number(discountAmount.toFixed(2)), subtotal),
        );
        couponFreeShipping = coupon.freeShipping;
        appliedCouponId = coupon.id;

        if (coupon.usageLimit !== null) {
          const incremented = await tx.coupon.updateMany({
            where: { id: coupon.id, usedCount: { lt: coupon.usageLimit } },
            data: { usedCount: { increment: 1 } },
          });
          if (incremented.count !== 1) {
            throw new AppError(
              "COUPON_USAGE_LIMIT_REACHED",
              "Coupon usage limit has been reached.",
              422,
            );
          }
        } else {
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }

      const totals = calculateOrderTotals({
        subtotal,
        discountAmount,
        couponFreeShipping,
        config,
      });

      const isRazorpay = params.input.paymentMethod === PaymentMethod.RAZORPAY;

      // 4. Create Order + OrderItem Snapshots + History + Payment
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: params.userId ?? null,
          status: OrderStatus.PENDING,
          fulfillmentStatus: "UNFULFILLED",
          subtotal: new Prisma.Decimal(totals.subtotal),
          shippingAmount: new Prisma.Decimal(totals.shippingAmount),
          discountAmount: new Prisma.Decimal(totals.discountAmount),
          taxAmount: new Prisma.Decimal(totals.taxAmount),
          total: new Prisma.Decimal(totals.total),
          customerName: resolvedAddress.fullName,
          customerEmail: resolvedAddress.email,
          customerPhone: resolvedAddress.phone,
          addressLine1: resolvedAddress.addressLine1,
          addressLine2: resolvedAddress.addressLine2,
          city: resolvedAddress.city,
          state: resolvedAddress.state,
          postalCode: resolvedAddress.postalCode,
          country: resolvedAddress.country,
          notes: params.input.notes ?? null,
          items: {
            create: orderLines.map((l) => ({
              variantId: l.variantId,
              productName: l.productName,
              sku: l.sku,
              weightGrams: l.weightGrams,
              quantity: l.quantity,
              unitPrice: new Prisma.Decimal(l.unitPrice),
              totalPrice: new Prisma.Decimal(l.totalPrice),
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PENDING,
              note:
                isRazorpay
                  ? "Order created; awaiting online payment confirmation"
                  : "Cash on Delivery order placed",
              changedById: params.userId ?? null,
            },
          },
        },
      });

      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          provider: params.input.paymentMethod,
          status: PaymentStatus.PENDING,
          amount: new Prisma.Decimal(totals.total),
          providerOrderId: isRazorpay ? null : idemToken,
          transactionReference: idemToken,
        },
      });

      if (appliedCouponId) {
        await tx.couponRedemption.create({
          data: {
            couponId: appliedCouponId,
            userId: params.userId ?? null,
            orderId: order.id,
            discount: new Prisma.Decimal(totals.discountAmount),
          },
        });
      }

      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      for (const l of orderLines) {
        await tx.inventoryMovement.create({
          data: {
            variantId: l.variantId,
            type: isRazorpay
              ? InventoryMovementType.STOCK_OUT
              : InventoryMovementType.ORDER,
            quantity: l.quantity,
            previousStock: l.previousStock,
            newStock: l.previousStock - l.quantity,
            note: isRazorpay
              ? `Reserved for online checkout (${orderNumber})`
              : `Order placed (${orderNumber})`,
            createdById: params.userId ?? null,
          },
        });

        if (isRazorpay) {
          await tx.stockReservation.create({
            data: {
              orderId: order.id,
              variantId: l.variantId,
              quantity: l.quantity,
              status: ReservationStatus.ACTIVE,
              expiresAt,
            },
          });
        }
      }

      // 5. For COD orders, clear user's DB cart immediately on confirmation
      if (!isRazorpay && params.userId) {
        const userCart = await tx.cart.findFirst({
          where: { userId: params.userId },
          select: { id: true },
        });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
        }
      }

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        total: totals.total,
        paymentMethod: payment.provider,
        paymentStatus: payment.status,
      };
    });
  } catch (err) {
    // Handle parallel unique-constraint replay on idempotency key gracefully
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const replay = await prisma.payment.findFirst({
        where: {
          OR: [
            { providerOrderId: idemToken },
            { transactionReference: idemToken },
          ],
        },
        include: { order: true },
      });
      if (replay?.order) {
        return {
          order: {
            id: replay.order.id,
            orderNumber: replay.order.orderNumber,
            status: replay.order.status,
            total: Number(replay.order.total),
            paymentMethod: replay.provider,
            paymentStatus: replay.status,
          },
          receiptToken: createOrderReceiptToken(replay.order.orderNumber),
          idempotentReplay: true,
        };
      }
    }
    throw err;
  }

  invalidateCatalogCache();

  return {
    order: createdResult,
    receiptToken: createOrderReceiptToken(createdResult.orderNumber),
    idempotentReplay: false,
  };
}

