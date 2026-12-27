import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import {
  CONTENT_CACHE_TAGS,
  invalidateContentPageCache,
  invalidateHomepageCache,
  invalidateSiteSettingsCache,
} from "@/lib/cache/content-cache";
import { logAdminActivity } from "@/lib/services/activity.service";
import { sanitizePlainText, sanitizeSafeLink } from "@/lib/utils/sanitize";

export type HomepageSectionKey = "hero" | "categories" | "featured" | "brandStory";

export type HomepageConfigDTO = {
  announcementText: string;
  showHero: boolean;
  showCategories: boolean;
  showFeatured: boolean;
  showBrandStory: boolean;
  featuredLimit: number;
  sectionOrder: HomepageSectionKey[];
  featuredEyebrow: string;
  featuredHeading: string;
  featuredDescription: string;
  categoriesEyebrow: string;
  categoriesHeading: string;
  categoriesDescription: string;
  trustStripItems: Array<{ title: string; subtitle: string }>;
  marqueeItems: string[];
  brandStory: {
    eyebrow: string;
    headingTop: string;
    headingAccent: string;
    paragraph: string;
    image: string;
    ctaLabel: string;
    ctaLink: string;
    pillarsLine: string;
    values: Array<{ title: string; description: string }>;
  };
};

export type ContentPageDTO = {
  id: string;
  slug: string;
  eyebrow: string | null;
  title: string;
  summary: string | null;
  sections: Array<{ heading: string; body: string }>;
  isPublished: boolean;
  updatedAt: string;
};

export type SiteContentSettingsDTO = {
  storeName: string;
  brandHouse: string;
  storeLogoUrl: string | null;
  currency: string;
  storeTimezone: string;
  announcementText: string;
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  contactHours: string;
  contactGiftingNote: string;
  footerTagline: string;
  footerDescription: string;
  socialInstagramUrl: string | null;
  socialFacebookUrl: string | null;
};

const HOMEPAGE_CONFIG_KEY = "homepage_config_json";

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfigDTO = {
  announcementText: "PURELY CRAFTED — NATURALLY CRISP",
  showHero: true,
  showCategories: true,
  showFeatured: true,
  showBrandStory: true,
  featuredLimit: 4,
  sectionOrder: ["hero", "categories", "featured", "brandStory"],
  featuredEyebrow: "Handpicked for you",
  featuredHeading: "Signature Selection",
  featuredDescription:
    "Four distinct cashew flavours, slow roasted in small batches and sealed fresh to order.",
  categoriesEyebrow: "Discover our collection",
  categoriesHeading: "Find your favourite crunch",
  categoriesDescription:
    "Premium cashews, carefully crafted for every craving and every occasion.",
  trustStripItems: [
    { title: "Premium", subtitle: "Hand-selected" },
    { title: "Natural", subtitle: "Pure goodness" },
    { title: "Perfect", subtitle: "Crisp roast" },
  ],
  marqueeItems: [
    "Chilli Dry Roasted",
    "Pepper",
    "Plain",
    "Toasted",
  ],
  brandStory: {
    eyebrow: "A brand by Elite Bazaar",
    headingTop: "Crafted with care.",
    headingAccent: "Savoured with joy.",
    paragraph:
      "At Crunch & Clove, we believe that great snacking starts with great ingredients. Our collection brings together carefully crafted flavours and the simple pleasure of a perfect crunch.",
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1200&q=85",
    ctaLabel: "Discover our story",
    ctaLink: "/about",
    pillarsLine: "Quality / Purity / Goodness",
    values: [
      {
        title: "Naturally Inspired",
        description:
          "A celebration of flavour and thoughtfully selected ingredients.",
      },
      {
        title: "Quality In Every Bite",
        description:
          "Carefully presented products for a premium snacking experience.",
      },
    ],
  },
};

export const DEFAULT_SITE_CONTENT_SETTINGS: SiteContentSettingsDTO = {
  storeName: "Crunch & Clove",
  brandHouse: "Elite Bazaar",
  storeLogoUrl: null,
  currency: "INR",
  storeTimezone: "Asia/Kolkata",
  announcementText: "PURELY CRAFTED — NATURALLY CRISP",
  supportEmail: "",
  supportPhone: "",
  businessAddress: "",
  contactHours: "Monday – Saturday, 9:30 AM – 6:30 PM IST",
  contactGiftingNote:
    "Custom curated packs in 100 g, 200 g, and 500 g formats are available for celebrations and corporate hampers.",
  footerTagline: "Purely Crafted · Naturally Crisp",
  footerDescription:
    "Crunch & Clove is a refined cashew snacking brand by Elite Bazaar, celebrating whole kernels, balanced seasoning, and crisp small-batch quality.",
  socialInstagramUrl: "https://instagram.com",
  socialFacebookUrl: "https://facebook.com",
};

function parseHomepageConfig(
  rawJson: string | undefined,
  announcementFromSetting: string | undefined,
): HomepageConfigDTO {
  const announcementText =
    announcementFromSetting?.trim() || DEFAULT_HOMEPAGE_CONFIG.announcementText;

  if (!rawJson) {
    return { ...DEFAULT_HOMEPAGE_CONFIG, announcementText };
  }

  try {
    const parsed = JSON.parse(rawJson) as Partial<HomepageConfigDTO>;
    const orderCandidate = Array.isArray(parsed.sectionOrder)
      ? parsed.sectionOrder.filter((s): s is HomepageSectionKey =>
          ["hero", "categories", "featured", "brandStory"].includes(s),
        )
      : [];
    const validOrder: HomepageSectionKey[] =
      orderCandidate.length === 4 && new Set(orderCandidate).size === 4
        ? orderCandidate
        : DEFAULT_HOMEPAGE_CONFIG.sectionOrder;

    return {
      announcementText,
      showHero: parsed.showHero ?? DEFAULT_HOMEPAGE_CONFIG.showHero,
      showCategories: parsed.showCategories ?? DEFAULT_HOMEPAGE_CONFIG.showCategories,
      showFeatured: parsed.showFeatured ?? DEFAULT_HOMEPAGE_CONFIG.showFeatured,
      showBrandStory: parsed.showBrandStory ?? DEFAULT_HOMEPAGE_CONFIG.showBrandStory,
      featuredLimit:
        typeof parsed.featuredLimit === "number" &&
        parsed.featuredLimit >= 1 &&
        parsed.featuredLimit <= 12
          ? parsed.featuredLimit
          : DEFAULT_HOMEPAGE_CONFIG.featuredLimit,
      sectionOrder: validOrder,
      featuredEyebrow:
        parsed.featuredEyebrow || DEFAULT_HOMEPAGE_CONFIG.featuredEyebrow,
      featuredHeading:
        parsed.featuredHeading || DEFAULT_HOMEPAGE_CONFIG.featuredHeading,
      featuredDescription:
        parsed.featuredDescription || DEFAULT_HOMEPAGE_CONFIG.featuredDescription,
      categoriesEyebrow:
        parsed.categoriesEyebrow || DEFAULT_HOMEPAGE_CONFIG.categoriesEyebrow,
      categoriesHeading:
        parsed.categoriesHeading || DEFAULT_HOMEPAGE_CONFIG.categoriesHeading,
      categoriesDescription:
        parsed.categoriesDescription || DEFAULT_HOMEPAGE_CONFIG.categoriesDescription,
      trustStripItems:
        Array.isArray(parsed.trustStripItems) && parsed.trustStripItems.length === 3
          ? parsed.trustStripItems
          : DEFAULT_HOMEPAGE_CONFIG.trustStripItems,
      marqueeItems:
        Array.isArray(parsed.marqueeItems) && parsed.marqueeItems.length >= 2
          ? parsed.marqueeItems
          : DEFAULT_HOMEPAGE_CONFIG.marqueeItems,
      brandStory: {
        ...DEFAULT_HOMEPAGE_CONFIG.brandStory,
        ...(parsed.brandStory ?? {}),
        ctaLink: sanitizeSafeLink(parsed.brandStory?.ctaLink, "/about"),
        values:
          Array.isArray(parsed.brandStory?.values) &&
          parsed.brandStory.values.length > 0
            ? parsed.brandStory.values
            : DEFAULT_HOMEPAGE_CONFIG.brandStory.values,
      },
    };
  } catch {
    return { ...DEFAULT_HOMEPAGE_CONFIG, announcementText };
  }
}

export async function getStorefrontHomepageConfig(): Promise<HomepageConfigDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_CACHE_TAGS.homepage);

  const settings = await prisma.storeSetting.findMany({
    where: {
      key: { in: ["announcement_text", HOMEPAGE_CONFIG_KEY] },
    },
  });
  const map = new Map(settings.map((s) => [s.key, s.value]));
  return parseHomepageConfig(
    map.get(HOMEPAGE_CONFIG_KEY),
    map.get("announcement_text"),
  );
}

export async function getAdminHomepageWorkspace() {
  const [config, products, categories] = await Promise.all([
    getStorefrontHomepageConfig(),
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        isFeatured: true,
        isBestSeller: true,
        category: { select: { name: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    }),
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
        showOnHomepage: true,
        sortOrder: true,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  return {
    config,
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      categoryName: p.category.name,
      image: p.images[0]?.url ?? null,
    })),
    categories,
  };
}

export async function updateAdminHomepageConfig(
  input: HomepageConfigDTO & {
    featuredProductIds?: string[];
    homepageCategoryIds?: string[];
  },
  adminId: string,
  ipAddress?: string | null,
) {
  const { featuredProductIds, homepageCategoryIds, announcementText, ...rest } = input;
  const serializedConfig = JSON.stringify({
    announcementText,
    ...rest,
  });

  await prisma.$transaction(async (tx) => {
    await tx.storeSetting.upsert({
      where: { key: "announcement_text" },
      update: { value: announcementText },
      create: { key: "announcement_text", value: announcementText },
    });

    await tx.storeSetting.upsert({
      where: { key: HOMEPAGE_CONFIG_KEY },
      update: { value: serializedConfig },
      create: { key: HOMEPAGE_CONFIG_KEY, value: serializedConfig },
    });

    if (featuredProductIds) {
      await tx.product.updateMany({
        where: { id: { notIn: featuredProductIds } },
        data: { isFeatured: false },
      });
      if (featuredProductIds.length > 0) {
        await tx.product.updateMany({
          where: { id: { in: featuredProductIds } },
          data: { isFeatured: true },
        });
      }
    }

    if (homepageCategoryIds) {
      await tx.category.updateMany({
        where: { id: { notIn: homepageCategoryIds } },
        data: { showOnHomepage: false },
      });
      if (homepageCategoryIds.length > 0) {
        await tx.category.updateMany({
          where: { id: { in: homepageCategoryIds } },
          data: { showOnHomepage: true },
        });
      }
    }
  });

  await logAdminActivity({
    adminId,
    action: "UPDATE_HOMEPAGE_CONFIG",
    resource: "StoreSetting",
    resourceId: HOMEPAGE_CONFIG_KEY,
    metadata: {
      sectionOrder: input.sectionOrder,
      featuredLimit: input.featuredLimit,
      featuredProductCount: featuredProductIds?.length,
      homepageCategoryCount: homepageCategoryIds?.length,
    },
    ipAddress,
  });

  invalidateHomepageCache();
  invalidateCatalogCache();
  return getAdminHomepageWorkspace();
}

function mapContentPage(row: {
  id: string;
  slug: string;
  eyebrow: string | null;
  title: string;
  summary: string | null;
  sectionsJson: string;
  isPublished: boolean;
  updatedAt: Date;
}): ContentPageDTO {
  let sections: Array<{ heading: string; body: string }> = [];
  try {
    const parsed = JSON.parse(row.sectionsJson);
    if (Array.isArray(parsed)) {
      sections = parsed
        .filter(
          (item): item is { heading: string; body: string } =>
            typeof item?.heading === "string" && typeof item?.body === "string",
        )
        .map((item) => ({
          heading: sanitizePlainText(item.heading),
          body: sanitizePlainText(item.body),
        }));
    }
  } catch {
    sections = [];
  }

  return {
    id: row.id,
    slug: row.slug,
    eyebrow: row.eyebrow ? sanitizePlainText(row.eyebrow) : null,
    title: sanitizePlainText(row.title),
    summary: row.summary ? sanitizePlainText(row.summary) : null,
    sections,
    isPublished: row.isPublished,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getStorefrontContentPage(
  slug: string,
): Promise<ContentPageDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_CACHE_TAGS.contentPages);

  const row = await prisma.contentPage.findUnique({ where: { slug } });
  if (!row || !row.isPublished) return null;
  return mapContentPage(row);
}

export async function listAdminContentPages(): Promise<ContentPageDTO[]> {
  const rows = await prisma.contentPage.findMany({
    orderBy: { slug: "asc" },
  });
  return rows.map(mapContentPage);
}

export async function updateAdminContentPage(
  input: {
    slug: string;
    eyebrow?: string | null;
    title: string;
    summary?: string | null;
    sections: Array<{ heading: string; body: string }>;
    isPublished: boolean;
  },
  adminId: string,
  ipAddress?: string | null,
): Promise<ContentPageDTO> {
  const cleanSections = input.sections.map((s) => ({
    heading: sanitizePlainText(s.heading),
    body: sanitizePlainText(s.body),
  }));

  const saved = await prisma.contentPage.upsert({
    where: { slug: input.slug },
    update: {
      eyebrow: input.eyebrow ? sanitizePlainText(input.eyebrow) : null,
      title: sanitizePlainText(input.title),
      summary: input.summary ? sanitizePlainText(input.summary) : null,
      sectionsJson: JSON.stringify(cleanSections),
      isPublished: input.isPublished,
    },
    create: {
      slug: input.slug,
      eyebrow: input.eyebrow ? sanitizePlainText(input.eyebrow) : null,
      title: sanitizePlainText(input.title),
      summary: input.summary ? sanitizePlainText(input.summary) : null,
      sectionsJson: JSON.stringify(cleanSections),
      isPublished: input.isPublished,
    },
  });

  await logAdminActivity({
    adminId,
    action: "UPDATE_CONTENT_PAGE",
    resource: "ContentPage",
    resourceId: saved.id,
    metadata: { slug: saved.slug, isPublished: saved.isPublished },
    ipAddress,
  });

  invalidateContentPageCache(saved.slug);
  return mapContentPage(saved);
}

const PUBLIC_SITE_KEYS = [
  "store_name",
  "brand_house",
  "store_logo_url",
  "currency",
  "store_timezone",
  "announcement_text",
  "support_email",
  "support_phone",
  "business_address",
  "contact_hours",
  "contact_gifting_note",
  "footer_tagline",
  "footer_description",
  "social_instagram_url",
  "social_facebook_url",
] as const;

export async function getStorefrontSiteSettings(): Promise<SiteContentSettingsDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_CACHE_TAGS.siteSettings);

  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...PUBLIC_SITE_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const read = (key: string, fallback: string) => {
    const val = map.get(key);
    return val !== undefined && val.trim() !== "" ? sanitizePlainText(val) : fallback;
  };

  return {
    storeName: read("store_name", DEFAULT_SITE_CONTENT_SETTINGS.storeName),
    brandHouse: read("brand_house", DEFAULT_SITE_CONTENT_SETTINGS.brandHouse),
    storeLogoUrl: map.get("store_logo_url")?.trim() || null,
    currency: read("currency", DEFAULT_SITE_CONTENT_SETTINGS.currency),
    storeTimezone: read(
      "store_timezone",
      DEFAULT_SITE_CONTENT_SETTINGS.storeTimezone,
    ),
    announcementText: read(
      "announcement_text",
      DEFAULT_SITE_CONTENT_SETTINGS.announcementText,
    ),
    supportEmail: map.get("support_email")?.trim() ?? "",
    supportPhone: map.get("support_phone")?.trim() ?? "",
    businessAddress: map.get("business_address")?.trim() ?? "",
    contactHours: read("contact_hours", DEFAULT_SITE_CONTENT_SETTINGS.contactHours),
    contactGiftingNote: read(
      "contact_gifting_note",
      DEFAULT_SITE_CONTENT_SETTINGS.contactGiftingNote,
    ),
    footerTagline: read(
      "footer_tagline",
      DEFAULT_SITE_CONTENT_SETTINGS.footerTagline,
    ),
    footerDescription: read(
      "footer_description",
      DEFAULT_SITE_CONTENT_SETTINGS.footerDescription,
    ),
    socialInstagramUrl:
      map.get("social_instagram_url") !== undefined
        ? map.get("social_instagram_url")?.trim() || null
        : DEFAULT_SITE_CONTENT_SETTINGS.socialInstagramUrl,
    socialFacebookUrl:
      map.get("social_facebook_url") !== undefined
        ? map.get("social_facebook_url")?.trim() || null
        : DEFAULT_SITE_CONTENT_SETTINGS.socialFacebookUrl,
  };
}

export async function updateAdminSiteContentSettings(
  input: {
    supportEmail: string;
    supportPhone: string;
    businessAddress: string;
    contactHours: string;
    contactGiftingNote: string;
    footerTagline: string;
    footerDescription: string;
    socialInstagramUrl: string | null;
    socialFacebookUrl: string | null;
  },
  adminId: string,
  ipAddress?: string | null,
): Promise<SiteContentSettingsDTO> {
  const pairs: Array<[string, string]> = [
    ["support_email", input.supportEmail.trim()],
    ["support_phone", sanitizePlainText(input.supportPhone)],
    ["business_address", sanitizePlainText(input.businessAddress)],
    ["contact_hours", sanitizePlainText(input.contactHours)],
    ["contact_gifting_note", sanitizePlainText(input.contactGiftingNote)],
    ["footer_tagline", sanitizePlainText(input.footerTagline)],
    ["footer_description", sanitizePlainText(input.footerDescription)],
    ["social_instagram_url", input.socialInstagramUrl?.trim() ?? ""],
    ["social_facebook_url", input.socialFacebookUrl?.trim() ?? ""],
  ];

  await prisma.$transaction(
    pairs.map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      }),
    ),
  );

  await logAdminActivity({
    adminId,
    action: "UPDATE_SITE_CONTENT_SETTINGS",
    resource: "StoreSetting",
    metadata: { keys: pairs.map(([k]) => k) },
    ipAddress,
  });

  invalidateSiteSettingsCache();
  return getStorefrontSiteSettings();
}

export async function getAdminContentWorkspace() {
  const [pages, siteSettings] = await Promise.all([
    listAdminContentPages(),
    getStorefrontSiteSettings(),
  ]);
  return { pages, siteSettings };
}

export function ensureValidContentSlug(slug: string) {
  if (!["about", "shipping", "returns", "privacy", "terms"].includes(slug)) {
    throw new AppError("NOT_FOUND", "Content page not found", 404);
  }
}
