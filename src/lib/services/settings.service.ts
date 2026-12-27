import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import {
  invalidateHomepageCache,
  invalidateSiteSettingsCache,
} from "@/lib/cache/content-cache";
import {
  isRazorpayConfigured,
  resolvePaymentCapabilities,
} from "@/lib/payments/config";
import { logAdminActivity } from "@/lib/services/activity.service";
import { isCloudinaryConfigured } from "@/lib/storage/cloudinary";
import type { StoreSettingsUpdateInput } from "@/lib/validations/settings";

export type AdminStoreSettingsDTO = {
  storeName: string;
  brandHouse: string;
  storeLogoUrl: string;
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  currency: string;
  storeTimezone: string;
  shippingCharge: number;
  freeShippingThreshold: number;
  minOrderValue: number;
  taxPercentage: number;
  taxLabel: string;
  codEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  effectiveOnlinePaymentsEnabled: boolean;
  orderCancellationEnabled: boolean;
  orderCancellationWindowHours: number;
  maintenanceMode: boolean;
  socialInstagramUrl: string;
  socialFacebookUrl: string;
};

export type IntegrationStatusDTO = {
  databaseConnected: boolean;
  razorpayConfigured: boolean;
  cloudinaryConfigured: boolean;
  emailProviderConfigured: boolean;
};

const STORE_SETTING_KEYS = [
  "store_name",
  "brand_house",
  "store_logo_url",
  "support_email",
  "support_phone",
  "business_address",
  "currency",
  "store_timezone",
  "shipping_charge",
  "free_shipping_threshold",
  "min_order_value",
  "tax_percentage",
  "tax_label",
  "cod_enabled",
  "online_payments_enabled",
  "order_cancellation_enabled",
  "order_cancellation_window_hours",
  "maintenance_mode",
  "social_instagram_url",
  "social_facebook_url",
] as const;

function parseNum(raw: string | undefined, fallback = 0): number {
  const n = Number(raw ?? fallback);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export async function getAdminStoreSettingsWorkspace(): Promise<{
  settings: AdminStoreSettingsDTO;
  integrations: IntegrationStatusDTO;
}> {
  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...STORE_SETTING_KEYS] } },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const capabilities = resolvePaymentCapabilities(map);

  const settings: AdminStoreSettingsDTO = {
    storeName: map["store_name"]?.trim() || "Crunch & Clove",
    brandHouse: map["brand_house"]?.trim() || "Elite Bazaar",
    storeLogoUrl: map["store_logo_url"]?.trim() || "",
    supportEmail: map["support_email"]?.trim() || "",
    supportPhone: map["support_phone"]?.trim() || "",
    businessAddress: map["business_address"]?.trim() || "",
    currency: map["currency"]?.trim() || "INR",
    storeTimezone: map["store_timezone"]?.trim() || "Asia/Kolkata",
    shippingCharge: parseNum(map["shipping_charge"], 0),
    freeShippingThreshold: parseNum(map["free_shipping_threshold"], 0),
    minOrderValue: parseNum(map["min_order_value"], 0),
    taxPercentage: parseNum(map["tax_percentage"], 0),
    taxLabel: map["tax_label"]?.trim() || "GST",
    codEnabled: capabilities.codEnabled,
    onlinePaymentsEnabled: map["online_payments_enabled"] === "true",
    effectiveOnlinePaymentsEnabled: capabilities.onlinePaymentsEnabled,
    orderCancellationEnabled:
      map["order_cancellation_enabled"] === undefined
        ? true
        : map["order_cancellation_enabled"] === "true",
    orderCancellationWindowHours: Math.floor(
      parseNum(map["order_cancellation_window_hours"], 0),
    ),
    maintenanceMode: map["maintenance_mode"] === "true",
    socialInstagramUrl: map["social_instagram_url"]?.trim() || "",
    socialFacebookUrl: map["social_facebook_url"]?.trim() || "",
  };

  const integrations: IntegrationStatusDTO = {
    databaseConnected: true,
    razorpayConfigured: isRazorpayConfigured(),
    cloudinaryConfigured: isCloudinaryConfigured(),
    emailProviderConfigured: Boolean(
      process.env.RESEND_API_KEY || process.env.SMTP_HOST,
    ),
  };

  return { settings, integrations };
}

export async function updateAdminStoreSettings(
  input: StoreSettingsUpdateInput,
  adminId: string,
  ipAddress?: string | null,
) {
  if (input.onlinePaymentsEnabled && !isRazorpayConfigured()) {
    throw new AppError(
      "INTEGRATION_NOT_CONFIGURED",
      "Online payments require RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in server environment variables.",
      422,
    );
  }

  const pairs: Array<[string, string]> = [
    ["store_name", input.storeName],
    ["brand_house", input.brandHouse],
    ["store_logo_url", input.storeLogoUrl],
    ["support_email", input.supportEmail],
    ["support_phone", input.supportPhone],
    ["business_address", input.businessAddress],
    ["currency", input.currency],
    ["store_timezone", input.storeTimezone],
    ["shipping_charge", String(input.shippingCharge)],
    ["free_shipping_threshold", String(input.freeShippingThreshold)],
    ["min_order_value", String(input.minOrderValue)],
    ["tax_percentage", String(input.taxPercentage)],
    ["tax_label", input.taxLabel],
    ["cod_enabled", String(input.codEnabled)],
    ["online_payments_enabled", String(input.onlinePaymentsEnabled)],
    ["order_cancellation_enabled", String(input.orderCancellationEnabled)],
    [
      "order_cancellation_window_hours",
      String(input.orderCancellationWindowHours),
    ],
    ["maintenance_mode", String(input.maintenanceMode)],
    ["social_instagram_url", input.socialInstagramUrl],
    ["social_facebook_url", input.socialFacebookUrl],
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
    action: "UPDATE_STORE_SETTINGS",
    resource: "StoreSetting",
    metadata: {
      storeName: input.storeName,
      currency: input.currency,
      shippingCharge: input.shippingCharge,
      freeShippingThreshold: input.freeShippingThreshold,
      minOrderValue: input.minOrderValue,
      taxPercentage: input.taxPercentage,
      codEnabled: input.codEnabled,
      onlinePaymentsEnabled: input.onlinePaymentsEnabled,
      orderCancellationEnabled: input.orderCancellationEnabled,
      orderCancellationWindowHours: input.orderCancellationWindowHours,
      maintenanceMode: input.maintenanceMode,
    },
    ipAddress,
  });

  invalidateSiteSettingsCache();
  invalidateHomepageCache();
  invalidateCatalogCache();
  revalidatePath("/checkout");
  revalidatePath("/account/orders");

  return getAdminStoreSettingsWorkspace();
}

