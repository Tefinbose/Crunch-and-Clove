import { z } from "zod";

export const customerProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const customerPasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128),
});

export const addressCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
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
  isDefault: z.boolean().default(false),
});

export const addressUpdateSchema = addressCreateSchema.partial();

export const adminCustomerStatusSchema = z.object({
  isActive: z.boolean(),
});

