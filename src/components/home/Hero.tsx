import HeroClient from "@/components/home/HeroClient";
import { getCachedHeroBannersSnapshot } from "@/lib/services/banner.service";
import { getStorefrontHomepageConfig } from "@/lib/services/content.service";

export default async function Hero() {
  const [bannerSnapshot, homepageConfig] = await Promise.all([
      getCachedHeroBannersSnapshot(),
      getStorefrontHomepageConfig(),
    ]);

  return (
    <HeroClient
      banners={bannerSnapshot.banners}
      nextTransitionAt={bannerSnapshot.nextTransitionAt}
      trustItems={homepageConfig.trustStripItems}
      marqueeItems={homepageConfig.marqueeItems}
    />
  );
}
