import { FulfillmentStatus, OrderStatus, PaymentMethod } from "@prisma/client";
import { z } from "zod";

export const checkoutAddressInputSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z
    .string()
    .trim()
    .email("Valid email address is required")
    .optional()
    .nullable()
    .or(z.literal("")),
  phone: z.string().trim().min(7, "Valid phone number is required").max(20),
  addressLine1: z.string().trim().min(5, "Address line 1 is required").max(250),
  addressLine2: z
    .string()
    .trim()
    .max(250)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  landmark: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  postalCode: z
    .string()
    .trim()
    .min(4, "Postal code is required")
    .max(16)
    .regex(/^[A-Za-z0-9\s-]+$/, "Invalid postal code format"),
  country: z.string().trim().min(2).max(100).default("India"),
});

const checkoutItemFallbackSchema = z
  .object({
    variantId: z.string().trim().min(1).optional(),
    sku: z.string().trim().min(1).optional(),
    quantity: z.coerce.number().int().min(1).max(100),
  })
  .refine((v) => Boolean(v.variantId || v.sku), {
    message: "Variant ID or SKU is required",
  });

export const checkoutValidateSchema = z.object({
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  items: z.array(checkoutItemFallbackSchema).max(100).optional(),
});

export const checkoutCreateOrderSchema = z
  .object({
    addressId: z.string().trim().min(1).optional(),
    address: checkoutAddressInputSchema.optional(),
    saveAddress: z.boolean().optional().default(false),
    couponCode: z
      .string()
      .trim()
      .max(40)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
    paymentMethod: z.enum([PaymentMethod.COD, PaymentMethod.RAZORPAY]),
    notes: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key is required")
      .max(80)
      .regex(/^[A-Za-z0-9_-]+$/, "Invalid idempotency key format"),
    items: z.array(checkoutItemFallbackSchema).max(100).optional(),
  })
  .refine((v) => Boolean(v.addressId || v.address), {
    message: "Delivery address is required",
  });

export const razorpayCreateOrderSchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required"),
  receiptToken: z.string().trim().optional(),
});

export const razorpayVerifySchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required"),
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
  receiptToken: z.string().trim().optional(),
});

export const adminOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  fulfillmentStatus: z.nativeEnum(FulfillmentStatus).optional(),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const adminOrderShipmentSchema = z.object({
  courierName: z.string().trim().min(2, "Courier name is required").max(120),
  trackingNumber: z
    .string()
    .trim()
    .min(2, "Tracking number is required")
    .max(120),
  trackingUrl: z
    .string()
    .trim()
    .url("Valid HTTPS tracking URL is required")
    .refine((u) => u.startsWith("https://"), {
      message: "Tracking URL must use HTTPS",
    })
    .optional()
    .nullable()
    .or(z.literal("")),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const adminOrderInternalNoteSchema = z.object({
  internalNotes: z.string().trim().max(2000),
});

export const adminPaymentActionSchema = z.object({
  action: z.enum(["mark_cod_paid", "refund"]),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  amount: z.coerce.number().finite().positive().optional(),
});

export const customerCancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a brief reason")
    .max(500)
    .optional(),
});

