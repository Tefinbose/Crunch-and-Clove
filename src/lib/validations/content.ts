import { InquiryStatus, NewsletterStatus } from "@prisma/client";
import { z } from "zod";
import { isApprovedImageUrl } from "@/lib/storage/cloudinary";
import { isValidHexColor, isValidSafeLink, sanitizePlainText } from "@/lib/utils/sanitize";

const cleanText = (min: number, max: number, label = "Field") =>
  z
    .string()
    .transform((val) => sanitizePlainText(val))
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} character${min === 1 ? "" : "s"}`)
        .max(max, `${label} must be at most ${max} characters`),
    );

const optionalCleanText = (max: number, label = "Field") =>
  z
    .string()
    .nullable()
    .transform((val) => {
      if (val === null) return null;
      const cleaned = sanitizePlainText(val);
      return cleaned.length > 0 ? cleaned : null;
    })
    .refine((val) => val === null || val.length <= max, `${label} must be at most ${max} characters`)
    .optional();

const approvedImageSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(500, "Image URL is too long")
  .refine(
    (val) => isApprovedImageUrl(val),
    "Image URL must be a local /images/ path or an approved HTTPS host (Cloudinary / Unsplash)",
  );

const optionalApprovedImageSchema = z
  .string()
  .nullable()
  .transform((val) => {
    if (val === null) return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine(
    (val) => val === null || isApprovedImageUrl(val),
    "Mobile image URL must be a local /images/ path or an approved HTTPS host",
  )
  .optional();

const safeLinkSchema = z
  .string()
  .trim()
  .min(1, "Button link is required")
  .max(300, "Button link is too long")
  .refine(
    (val) => isValidSafeLink(val),
    "Link must be an internal path (e.g. /shop) or an https:// URL",
  );

const optionalSafeUrlSchema = z
  .string()
  .nullable()
  .transform((val) => {
    if (val === null) return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine(
    (val) => {
      if (val === null) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    "URL must start with https://",
  )
  .optional();

const optionalDateTimeSchema = z
  .union([z.string(), z.date(), z.null()])
  .transform((val) => {
    if (val === null) return null;
    if (val instanceof Date) return Number.isNaN(val.getTime()) ? "INVALID" : val;
    const trimmed = val.trim();
    if (!trimmed) return null;
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? "INVALID" : d;
  })
  .refine((val) => val !== "INVALID", "Invalid date/time format")
  .transform((val) => (val === "INVALID" ? null : val))
  .optional();

// ==========================================
// 1. BANNERS
// ==========================================

export const bannerCreateSchema = z
  .object({
    eyebrow: optionalCleanText(120, "Eyebrow"),
    title: cleanText(2, 160, "Heading"),
    subtitle: optionalCleanText(400, "Description"),
    image: approvedImageSchema,
    mobileImage: optionalApprovedImageSchema,
    buttonText: optionalCleanText(60, "CTA label"),
    buttonLink: safeLinkSchema.optional().nullable().default("/shop"),
    tag: optionalCleanText(60, "Card tag"),
    badgeTitle: optionalCleanText(80, "Card title"),
    badgeSub: optionalCleanText(80, "Card subtitle"),
    accentColor: z
      .string()
      .nullable()
      .transform((val) => val?.trim() || "#D4AF37")
      .refine((val) => isValidHexColor(val), "Accent color must be a valid hex code like #D4AF37")
      .optional()
      .default("#D4AF37"),
    startsAt: optionalDateTimeSchema,
    expiresAt: optionalDateTimeSchema,
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().int().min(0).max(999).optional().default(0),
  })
  .refine(
    (data) => {
      if (data.startsAt && data.expiresAt) {
        return data.expiresAt > data.startsAt;
      }
      return true;
    },
    { message: "End date must be after start date", path: ["expiresAt"] },
  );

export const bannerUpdateSchema = z
  .object({
    eyebrow: optionalCleanText(120, "Eyebrow"),
    title: cleanText(2, 160, "Heading").optional(),
    subtitle: optionalCleanText(400, "Description"),
    image: approvedImageSchema.optional(),
    mobileImage: optionalApprovedImageSchema,
    buttonText: optionalCleanText(60, "CTA label"),
    buttonLink: safeLinkSchema.optional().nullable(),
    tag: optionalCleanText(60, "Card tag"),
    badgeTitle: optionalCleanText(80, "Card title"),
    badgeSub: optionalCleanText(80, "Card subtitle"),
    accentColor: z
      .string()
      .optional()
      .nullable()
      .refine((val) => !val || isValidHexColor(val), "Accent color must be a valid hex code"),
    startsAt: optionalDateTimeSchema,
    expiresAt: optionalDateTimeSchema,
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .refine(
    (data) => {
      if (data.startsAt && data.expiresAt) {
        return data.expiresAt > data.startsAt;
      }
      return true;
    },
    { message: "End date must be after start date", path: ["expiresAt"] },
  );

export const bannerReorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1, "Provide at least one banner ID"),
});

// ==========================================
// 2. HOMEPAGE CONFIGURATION
// ==========================================

export const homepageSectionKeySchema = z.enum([
  "hero",
  "categories",
  "featured",
  "brandStory",
]);

export const trustItemSchema = z.object({
  title: cleanText(1, 40, "Trust title"),
  subtitle: cleanText(1, 60, "Trust subtitle"),
});

export const brandStoryValueSchema = z.object({
  title: cleanText(2, 60, "Pillar title"),
  description: cleanText(4, 240, "Pillar description"),
});

export const brandStoryConfigSchema = z.object({
  eyebrow: cleanText(2, 80, "Eyebrow"),
  headingTop: cleanText(2, 80, "Heading top"),
  headingAccent: cleanText(2, 80, "Heading accent"),
  paragraph: cleanText(10, 600, "Story paragraph"),
  image: approvedImageSchema,
  ctaLabel: cleanText(2, 40, "CTA label"),
  ctaLink: safeLinkSchema,
  pillarsLine: cleanText(3, 80, "Pillars line"),
  values: z.array(brandStoryValueSchema).min(1).max(3),
});

export const homepageConfigUpdateSchema = z.object({
  announcementText: cleanText(2, 140, "Announcement text"),
  showHero: z.boolean(),
  showCategories: z.boolean(),
  showFeatured: z.boolean(),
  showBrandStory: z.boolean(),
  featuredLimit: z.number().int().min(1).max(12),
  sectionOrder: z
    .array(homepageSectionKeySchema)
    .length(4)
    .refine((arr) => new Set(arr).size === 4, "All four homepage sections must be listed once"),
  featuredEyebrow: cleanText(2, 60, "Featured eyebrow"),
  featuredHeading: cleanText(2, 100, "Featured heading"),
  featuredDescription: cleanText(4, 240, "Featured description"),
  categoriesEyebrow: cleanText(2, 60, "Categories eyebrow"),
  categoriesHeading: cleanText(2, 100, "Categories heading"),
  categoriesDescription: cleanText(4, 240, "Categories description"),
  trustStripItems: z.array(trustItemSchema).length(3),
  marqueeItems: z.array(cleanText(2, 50, "Marquee item")).min(2).max(10),
  brandStory: brandStoryConfigSchema,
  featuredProductIds: z.array(z.string().min(1)).optional(),
  homepageCategoryIds: z.array(z.string().min(1)).optional(),
});

// ==========================================
// 3. CONTENT PAGES & SITE / FOOTER SETTINGS
// ==========================================

export const allowedContentSlugSchema = z.enum([
  "about",
  "shipping",
  "returns",
  "privacy",
  "terms",
]);

export const contentSectionItemSchema = z.object({
  heading: cleanText(2, 120, "Section heading"),
  body: cleanText(5, 3000, "Section content"),
});

export const contentPageUpdateSchema = z.object({
  slug: allowedContentSlugSchema,
  eyebrow: optionalCleanText(80, "Eyebrow"),
  title: cleanText(2, 140, "Page title"),
  summary: optionalCleanText(400, "Summary"),
  sections: z.array(contentSectionItemSchema).min(1, "At least one section is required").max(20),
  isPublished: z.boolean().optional().default(true),
});

export const siteContentSettingsSchema = z.object({
  supportEmail: z.string().trim().email("Enter a valid support email").max(160),
  supportPhone: cleanText(4, 40, "Support phone"),
  businessAddress: cleanText(4, 300, "Business address"),
  contactHours: cleanText(4, 120, "Customer care hours"),
  contactGiftingNote: cleanText(5, 300, "Gifting & bulk note"),
  footerTagline: cleanText(3, 100, "Footer tagline"),
  footerDescription: cleanText(10, 350, "Footer description"),
  socialInstagramUrl: optionalSafeUrlSchema,
  socialFacebookUrl: optionalSafeUrlSchema,
});

// ==========================================
// 4. REVIEWS
// ==========================================

export const reviewSubmitSchema = z.object({
  rating: z.number().int().min(1, "Minimum rating is 1").max(5, "Maximum rating is 5"),
  title: optionalCleanText(120, "Review title"),
  comment: cleanText(5, 1500, "Review comment"),
});

export const adminReviewModerationSchema = z.object({
  isApproved: z.boolean(),
});

// ==========================================
// 5. CONTACT INQUIRIES
// ==========================================

export const contactSubmitSchema = z.object({
  name: cleanText(2, 100, "Name"),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: optionalCleanText(30, "Phone"),
  subject: cleanText(2, 140, "Subject"),
  message: cleanText(10, 2500, "Message"),
  // Anti-spam honeypot field — must stay empty for human visitors
  website: z.string().optional().default(""),
});

export const adminInquiryUpdateSchema = z.object({
  status: z.nativeEnum(InquiryStatus).optional(),
  adminNotes: optionalCleanText(2000, "Admin notes"),
});

// ==========================================
// 6. NEWSLETTER
// ==========================================

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  // Anti-spam honeypot
  company: z.string().optional().default(""),
});

export const newsletterUnsubscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
});

export const adminNewsletterUpdateSchema = z.object({
  status: z.nativeEnum(NewsletterStatus),
});

