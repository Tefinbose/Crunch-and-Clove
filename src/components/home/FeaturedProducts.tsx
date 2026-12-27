import FeaturedProductsClient from "@/components/home/FeaturedProductsClient";
import { getFeaturedStorefrontProducts } from "@/lib/services/storefront-catalog.service";
import { getStorefrontHomepageConfig } from "@/lib/services/content.service";

export default async function FeaturedProducts() {
  const [products, config] = await Promise.all([
    getFeaturedStorefrontProducts(),
    getStorefrontHomepageConfig(),
  ]);

  return (
    <FeaturedProductsClient
      products={products.slice(0, config.featuredLimit)}
      eyebrow={config.featuredEyebrow}
      heading={config.featuredHeading}
    />
  );
}
