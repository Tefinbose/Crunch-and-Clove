import {
  InventoryMovementType,
  ProductStatus,
} from "@prisma/client";
import { z } from "zod";
import { isApprovedImageUrl } from "@/lib/storage/cloudinary";

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const hexColorRegex = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidImageSrc(val: string): boolean {
  return isApprovedImageUrl(val);
}

const optionalTrimmed = (max = 5000) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

export const imageSrcSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(1000)
  .refine(isValidImageSrc, {
    message:
      "Image must be a local /images/ path or HTTPS URL from approved image hosts (images.unsplash.com, res.cloudinary.com)",
  });

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(120)
    .regex(slugRegex, "Slug must contain lowercase letters, numbers, and hyphens"),
  description: optionalTrimmed(1500),
  image: imageSrcSchema.optional().nullable().or(z.literal("")),
  accentColor: z
    .string()
    .trim()
    .regex(hexColorRegex, "Accent color must be a valid hex code like #D4AF37")
    .optional()
    .nullable()
    .or(z.literal("")),
  isActive: z.boolean().default(true),
  showOnHomepage: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

const nullableDecimal = (label: string) =>
  z.preprocess(
    (v) => {
      if (v === undefined || v === null || v === "") return null;
      return typeof v === "number" ? v : Number(v);
    },
    z.number({ message: `${label} must be a valid number` }).finite().nullable(),
  );

const optionalPatchDecimal = (label: string) =>
  z.preprocess(
    (v) => {
      if (v === undefined) return undefined;
      if (v === null || v === "") return null;
      return typeof v === "number" ? v : Number(v);
    },
    z
      .number({ message: `${label} must be a valid number` })
      .finite()
      .nullable()
      .optional(),
  );

export const variantInputSchema = z
  .object({
    id: z.string().optional(),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, "SKU is required")
      .max(64)
      .regex(/^[A-Z0-9_-]+$/, "SKU may only contain letters, numbers, - and _"),
    weightGrams: z.coerce
      .number()
      .int()
      .min(1, "Weight must be at least 1 g")
      .max(50000),
    price: nullableDecimal("Price"),
    compareAtPrice: nullableDecimal("MRP"),
    stock: z.coerce.number().int().min(0, "Stock cannot be negative").default(0),
    lowStockLimit: z.coerce.number().int().min(0).max(10000).default(5),
    isActive: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.price !== null && v.price <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Price must be greater than 0 (or leave empty for draft variants)",
      });
    }
    if (v.isActive && (v.price === null || v.price <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Active variants must have a valid price greater than 0",
      });
    }
    if (v.compareAtPrice !== null && v.compareAtPrice <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPrice"],
        message: "MRP must be greater than 0",
      });
    }
    if (
      v.price !== null &&
      v.compareAtPrice !== null &&
      v.compareAtPrice < v.price
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPrice"],
        message: "MRP cannot be lower than selling price",
      });
    }
  });

export const variantUpdateSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2)
      .max(64)
      .regex(/^[A-Z0-9_-]+$/, "SKU may only contain letters, numbers, - and _")
      .optional(),
    weightGrams: z.coerce.number().int().min(1).max(50000).optional(),
    price: optionalPatchDecimal("Price"),
    compareAtPrice: optionalPatchDecimal("MRP"),
    lowStockLimit: z.coerce.number().int().min(0).max(10000).optional(),
    isActive: z.boolean().optional(),
  });

export const productImageInputSchema = z.object({
  url: imageSrcSchema,
  alt: optionalTrimmed(255),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isPrimary: z.boolean().default(false),
});

export const productImageActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    url: imageSrcSchema,
    alt: optionalTrimmed(255),
    isPrimary: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("update"),
    imageId: z.string().min(1),
    url: imageSrcSchema.optional(),
    alt: optionalTrimmed(255),
    isPrimary: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
  }),
  z.object({
    action: z.literal("reorder"),
    orderedIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal("remove"),
    imageId: z.string().min(1),
  }),
]);

export const productCreateSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(160)
    .regex(slugRegex, "Slug must contain lowercase letters, numbers, and hyphens"),
  categoryId: z.string().trim().min(1, "Category is required"),
  shortDescription: optionalTrimmed(400),
  description: z.string().trim().min(10, "Detailed description is required").max(10000),
  ingredients: optionalTrimmed(2000),
  nutritionInfo: optionalTrimmed(3000),
  allergenInfo: optionalTrimmed(1000),
  storageInfo: optionalTrimmed(500),
  shelfLife: optionalTrimmed(200),
  originCountry: optionalTrimmed(150),
  spiceLevel: z.coerce.number().int().min(0).max(3).default(0),
  accentColor: z
    .string()
    .trim()
    .regex(hexColorRegex, "Accent color must be a valid hex code")
    .optional()
    .nullable()
    .or(z.literal("")),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.DRAFT),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  metaTitle: optionalTrimmed(180),
  metaDescription: optionalTrimmed(500),
  images: z.array(productImageInputSchema).optional().default([]),
  variants: z.array(variantInputSchema).optional().default([]),
});

export const productUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(160)
    .regex(slugRegex, "Slug must contain lowercase letters, numbers, and hyphens")
    .optional(),
  categoryId: z.string().trim().min(1).optional(),
  shortDescription: optionalTrimmed(400),
  description: z.string().trim().min(10).max(10000).optional(),
  ingredients: optionalTrimmed(2000),
  nutritionInfo: optionalTrimmed(3000),
  allergenInfo: optionalTrimmed(1000),
  storageInfo: optionalTrimmed(500),
  shelfLife: optionalTrimmed(200),
  originCountry: optionalTrimmed(150),
  spiceLevel: z.coerce.number().int().min(0).max(3).optional(),
  accentColor: z
    .string()
    .trim()
    .regex(hexColorRegex)
    .optional()
    .nullable()
    .or(z.literal("")),
  status: z.nativeEnum(ProductStatus).optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  metaTitle: optionalTrimmed(180),
  metaDescription: optionalTrimmed(500),
});

export const bulkProductStatusSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Select at least one product"),
  status: z.nativeEnum(ProductStatus),
});

export const inventoryAdjustSchema = z
  .object({
    variantId: z.string().trim().min(1, "Variant is required"),
    type: z.enum([
      InventoryMovementType.STOCK_IN,
      InventoryMovementType.STOCK_OUT,
      InventoryMovementType.ADJUSTMENT,
    ]),
    quantity: z.coerce.number().int().min(0, "Quantity must be 0 or greater"),
    note: z.string().trim().min(2, "Adjustment reason is required").max(500),
  })
  .superRefine((val, ctx) => {
    if (
      (val.type === InventoryMovementType.STOCK_IN ||
        val.type === InventoryMovementType.STOCK_OUT) &&
      val.quantity <= 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantity"],
        message: "Stock addition or reduction quantity must be greater than 0",
      });
    }
  });

