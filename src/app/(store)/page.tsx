import Hero from "@/components/home/Hero";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import BrandStory from "@/components/home/BrandStory";
import {
  getStorefrontHomepageConfig,
  type HomepageSectionKey,
} from "@/lib/services/content.service";

export default async function Home() {
  const config = await getStorefrontHomepageConfig();

  const sections: Record<HomepageSectionKey, React.ReactNode | null> = {
    hero: config.showHero ? <Hero /> : null,
    categories: config.showCategories ? <Categories /> : null,
    featured: config.showFeatured ? <FeaturedProducts /> : null,
    brandStory: config.showBrandStory ? (
      <BrandStory config={config.brandStory} />
    ) : null,
  };

  return (
    <>
      {config.sectionOrder.map((key) => {
        const node = sections[key];
        return node ? <div key={key}>{node}</div> : null;
      })}
    </>
  );
}
