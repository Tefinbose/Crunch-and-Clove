import { z } from "zod";
import { isApprovedImageUrl } from "@/lib/storage/cloudinary";
import { sanitizePlainText } from "@/lib/utils/sanitize";

const cleanText = (min: number, max: number, label = "Field") =>
  z
    .string()
    .transform((val) => sanitizePlainText(val))
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    );

const optionalCleanText = (max: number, label = "Field") =>
  z
    .string()
    .nullable()
    .transform((val) => {
      if (val === null) return "";
      return sanitizePlainText(val);
    })
    .refine((val) => val.length <= max, `${label} must be at most ${max} characters`)
    .optional()
    .default("");

const optionalApprovedLogoSchema = z
  .string()
  .nullable()
  .transform((val) => (val ? val.trim() : ""))
  .refine(
    (val) => val === "" || isApprovedImageUrl(val),
    "Logo URL must be a local /images/ path or an approved HTTPS host (Cloudinary / Unsplash)",
  )
  .optional()
  .default("");

const optionalEmailSchema = z
  .string()
  .nullable()
  .transform((val) => (val ? val.trim() : ""))
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    "Enter a valid support email address",
  )
  .optional()
  .default("");

const optionalHttpsUrlSchema = z
  .string()
  .nullable()
  .transform((val) => (val ? val.trim() : ""))
  .refine((val) => {
    if (!val) return true;
    try {
      return new URL(val).protocol === "https:";
    } catch {
      return false;
    }
  }, "Social links must use https://")
  .optional()
  .default("");

export const storeSettingsUpdateSchema = z.object({
  storeName: cleanText(2, 80, "Store name"),
  brandHouse: cleanText(2, 80, "Brand house"),
  storeLogoUrl: optionalApprovedLogoSchema,
  supportEmail: optionalEmailSchema,
  supportPhone: optionalCleanText(40, "Support phone"),
  businessAddress: optionalCleanText(300, "Business address"),
  currency: z.enum(["INR", "USD", "AED", "EUR", "GBP"]),
  storeTimezone: cleanText(2, 60, "Timezone"),
  shippingCharge: z.number().min(0).max(50000),
  freeShippingThreshold: z.number().min(0).max(1000000),
  minOrderValue: z.number().min(0).max(1000000),
  taxPercentage: z.number().min(0).max(100),
  taxLabel: cleanText(1, 30, "Tax label"),
  codEnabled: z.boolean(),
  onlinePaymentsEnabled: z.boolean(),
  orderCancellationEnabled: z.boolean(),
  orderCancellationWindowHours: z.number().int().min(0).max(720),
  maintenanceMode: z.boolean(),
  socialInstagramUrl: optionalHttpsUrlSchema,
  socialFacebookUrl: optionalHttpsUrlSchema,
});

export type StoreSettingsUpdateInput = z.infer<typeof storeSettingsUpdateSchema>;

