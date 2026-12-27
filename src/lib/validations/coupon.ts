import { CouponType } from "@prisma/client";
import { z } from "zod";

const optionalPositiveDecimal = z.preprocess(
  (v) => {
    if (v === undefined || v === null || v === "") return null;
    return typeof v === "number" ? v : Number(v);
  },
  z
    .number({ message: "Must be a valid number" })
    .finite()
    .positive("Must be greater than 0")
    .nullable()
    .optional(),
);

const optionalPositiveInt = z.preprocess(
  (v) => {
    if (v === undefined || v === null || v === "") return null;
    return typeof v === "number" ? v : Number(v);
  },
  z
    .number({ message: "Must be a valid whole number" })
    .int("Must be a whole number")
    .positive("Must be at least 1")
    .nullable()
    .optional(),
);

const optionalDate = z.preprocess(
  (v) => {
    if (v === undefined || v === null || v === "") return null;
    return v;
  },
  z.coerce.date().nullable().optional(),
);

const couponBaseSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Coupon code must be at least 3 characters")
    .max(40, "Coupon code must be at most 40 characters")
    .regex(/^[A-Z0-9_-]+$/, "Code may only contain letters, numbers, - and _"),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  type: z.nativeEnum(CouponType),
  value: z.coerce.number().finite().positive("Discount value must be greater than 0"),
  minOrderAmount: optionalPositiveDecimal,
  maxDiscount: optionalPositiveDecimal,
  freeShipping: z.boolean().default(false),
  usageLimit: optionalPositiveInt,
  perCustomerLimit: optionalPositiveInt,
  applicableProductIds: z.array(z.string().min(1)).optional().default([]),
  applicableCategoryIds: z.array(z.string().min(1)).optional().default([]),
  startsAt: optionalDate,
  expiresAt: optionalDate,
  isActive: z.boolean().default(true),
});

export const couponCreateSchema = couponBaseSchema.superRefine((v, ctx) => {
  if (v.type === CouponType.PERCENTAGE && v.value > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["value"],
      message: "Percentage discount cannot exceed 100%",
    });
  }
  if (v.startsAt && v.expiresAt && v.expiresAt <= v.startsAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["expiresAt"],
      message: "Expiry date must be after start date",
    });
  }
});

export const couponUpdateSchema = couponBaseSchema.partial().superRefine((v, ctx) => {
  if (v.type === CouponType.PERCENTAGE && v.value !== undefined && v.value > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["value"],
      message: "Percentage discount cannot exceed 100%",
    });
  }
  if (v.startsAt && v.expiresAt && v.expiresAt <= v.startsAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["expiresAt"],
      message: "Expiry date must be after start date",
    });
  }
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code").max(40),
  items: z
    .array(
      z
        .object({
          variantId: z.string().trim().min(1).optional(),
          sku: z.string().trim().min(1).optional(),
          quantity: z.coerce.number().int().min(1).max(100),
        })
        .refine((i) => Boolean(i.variantId || i.sku), {
          message: "Variant ID or SKU is required",
        }),
    )
    .optional(),
});

