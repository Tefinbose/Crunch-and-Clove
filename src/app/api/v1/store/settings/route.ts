import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getStoreCheckoutConfig } from "@/lib/services/checkout.service";
import { getStorefrontSiteSettings } from "@/lib/services/content.service";

export async function GET() {
  try {
    const [site, storeConfig] = await Promise.all([
      getStorefrontSiteSettings(),
      getStoreCheckoutConfig(),
    ]);

    return apiSuccess(
      {
        ...site,
        currency: storeConfig.currency,
        taxLabel: storeConfig.taxLabel,
        codEnabled: storeConfig.codEnabled,
        onlinePaymentsEnabled: storeConfig.onlinePaymentsEnabled,
        razorpayConfigured: storeConfig.razorpayConfigured,
        shippingCharge: storeConfig.shippingCharge,
        freeShippingThreshold: storeConfig.freeShippingThreshold,
        minOrderValue: storeConfig.minOrderValue,
        taxPercentage: storeConfig.taxPercentage,
        orderCancellationEnabled: storeConfig.orderCancellationEnabled,
        orderCancellationWindowHours: storeConfig.orderCancellationWindowHours,
        maintenanceMode: storeConfig.maintenanceMode,
      },
      "Store settings loaded successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
