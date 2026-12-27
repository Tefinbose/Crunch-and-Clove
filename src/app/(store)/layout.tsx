import { Suspense } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { CartProvider } from "@/components/store/CartProvider";
import { WishlistProvider } from "@/components/store/WishlistProvider";
import { getStorefrontCategories } from "@/lib/services/storefront-catalog.service";
import {
  getStorefrontHomepageConfig,
  getStorefrontSiteSettings,
} from "@/lib/services/content.service";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, homepageConfig, siteSettings] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontHomepageConfig(),
    getStorefrontSiteSettings(),
  ]);

  return (
    <CartProvider>
      <WishlistProvider>
        <Suspense
          fallback={
            <div className="h-[101px] border-b border-[#D4AF37]/15 bg-[#0B0B0B] sm:h-[107px]" />
          }
        >
          <Header
            categories={categories}
            announcementText={homepageConfig.announcementText}
            storeName={siteSettings.storeName}
            brandHouse={siteSettings.brandHouse}
            storeLogoUrl={siteSettings.storeLogoUrl}
          />
        </Suspense>
        <main>{children}</main>
        <Footer />
      </WishlistProvider>
    </CartProvider>
  );
}
