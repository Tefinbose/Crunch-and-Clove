import { z } from "zod";

export const cartAddItemSchema = z
  .object({
    variantId: z.string().trim().min(1).optional(),
    sku: z.string().trim().min(1).optional(),
    quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100).default(1),
  })
  .refine((v) => Boolean(v.variantId || v.sku), {
    message: "Either variantId or sku is required",
  });

export const cartUpdateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0, "Quantity cannot be negative").max(100),
});

export const cartMergeItemSchema = z
  .object({
    variantId: z.string().trim().min(1).optional(),
    sku: z.string().trim().min(1).optional(),
    quantity: z.coerce.number().int().min(1).max(100),
  })
  .refine((v) => Boolean(v.variantId || v.sku), {
    message: "Either variantId or sku is required",
  });

export const cartMergeSchema = z.object({
  items: z.array(cartMergeItemSchema).max(100),
});

export const cartValidateSchema = z.object({
  items: z.array(cartMergeItemSchema).max(100),
});

export const wishlistAddSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
});

