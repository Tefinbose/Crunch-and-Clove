import "dotenv/config";
import { PrismaClient, ProductStatus } from "@prisma/client";
import { CATALOG_PRODUCTS, CATEGORY_LABELS, type CategorySlug } from "../src/lib/catalog";

const prisma = new PrismaClient();

const CATEGORY_META: Record<
  CategorySlug,
  { sortOrder: number; description: string; accentColor: string; image: string }
> = {
  chilli: {
    sortOrder: 1,
    description: "Boldly spiced. Perfectly roasted.",
    accentColor: "#E53935",
    image:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=1000&q=85",
  },
  pepper: {
    sortOrder: 2,
    description: "A peppery delight.",
    accentColor: "#6B6258",
    image:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1000&q=85",
  },
  plain: {
    sortOrder: 3,
    description: "Simply wholesome.",
    accentColor: "#3B5BDB",
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1000&q=85",
  },
  toasted: {
    sortOrder: 4,
    description: "Golden crunch in every bite.",
    accentColor: "#C99A1B",
    image:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85",
  },
};

const INITIAL_BANNERS = [
  {
    eyebrow: "Curated by Elite Bazaar",
    title: "A Taste of\nPure Indulgence.",
    subtitle:
      "Discover the art of exceptional snacking. Premium cashews, slow roasted and thoughtfully crafted for moments worth savouring.",
    image:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1400&q=85",
    mobileImage:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=900&q=85",
    buttonText: "Explore Collection",
    buttonLink: "/shop",
    tag: "4 Flavours",
    badgeTitle: "Small-Batch Cashews",
    badgeSub: "200 g — Resealable",
    accentColor: "#D4AF37",
    sortOrder: 1,
  },
  {
    eyebrow: "Signature Bestseller",
    title: "Boldly Spiced.\nCrisp Heat.",
    subtitle:
      "Whole W240 cashews dry-roasted in small batches and finished with vibrant crushed red chilli and warm aromatic spices.",
    image:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=1400&q=85",
    mobileImage:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=900&q=85",
    buttonText: "Shop Chilli",
    buttonLink: "/shop?category=chilli",
    tag: "Bestseller",
    badgeTitle: "Chilli Dry Roasted",
    badgeSub: "Heat Level 3/3",
    accentColor: "#E53935",
    sortOrder: 2,
  },
  {
    eyebrow: "Aromatic Craft",
    title: "Cracked Pepper.\nRefined Bite.",
    subtitle:
      "Hand-selected whole cashews lightly toasted and coated in freshly cracked black pepper and fine sea salt.",
    image:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1400&q=85",
    mobileImage:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=900&q=85",
    buttonText: "Shop Pepper",
    buttonLink: "/shop?category=pepper",
    tag: "Popular",
    badgeTitle: "Pepper Cashews",
    badgeSub: "Heat Level 2/3",
    accentColor: "#B8B0A6",
    sortOrder: 3,
  },
  {
    eyebrow: "Pure & Wholesome",
    title: "Naturally Sweet.\nClean Crunch.",
    subtitle:
      "Grade-A whole cashews gently dried to preserve their creamy natural sweetness and crisp golden snap.",
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1400&q=85",
    mobileImage:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=900&q=85",
    buttonText: "Shop Plain",
    buttonLink: "/shop?category=plain",
    tag: "Classic",
    badgeTitle: "Plain Cashews",
    badgeSub: "100% Whole Kernels",
    accentColor: "#5C7CFA",
    sortOrder: 4,
  },
];

const DEFAULT_SETTINGS: Record<string, string> = {
  store_name: "Crunch & Clove",
  brand_house: "Elite Bazaar",
  announcement_text: "PURELY CRAFTED — NATURALLY CRISP",
  support_email: "",
  support_phone: "",
  business_address: "",
  currency: "INR",
  cod_enabled: "true",
  online_payments_enabled: "false",
  shipping_charge: "0",
  free_shipping_threshold: "0",
  min_order_value: "0",
  tax_percentage: "0",
  maintenance_mode: "false",
};

const INITIAL_CONTENT_PAGES = [
  {
    slug: "about",
    eyebrow: "Our Story — Elite Bazaar",
    title: "Purely Crafted. Naturally Crisp.",
    summary:
      "Crunch & Clove was founded under Elite Bazaar with a simple conviction: everyday snacking deserves the same care, ingredient honesty, and presentation as fine pantry fare.",
    sectionsJson: JSON.stringify([
      {
        heading: "Careful Grading",
        body: "Every batch begins with whole, uniformly graded kernels selected for natural sweetness, clean appearance, and satisfying bite.",
      },
      {
        heading: "Small-Batch Roasting",
        body: "Slow roasting ensures even golden warmth and preserves crunch without heavy oils or artificial fillers.",
      },
      {
        heading: "Honest Seasoning",
        body: "From fiery red chilli to freshly cracked black pepper, each spice blend is balanced to complement rather than mask the nut.",
      },
    ]),
  },
  {
    slug: "shipping",
    eyebrow: "Customer Care",
    title: "Shipping Policy",
    summary: "How we pack, dispatch, and deliver your roasted cashews across India.",
    sectionsJson: JSON.stringify([
      {
        heading: "Dispatch Timelines",
        body: "Orders are freshly packed and dispatched within 1 to 2 business days from confirmation. Orders placed on Sundays or public holidays ship on the next working day.",
      },
      {
        heading: "Delivery Estimates",
        body: "Standard delivery typically arrives within 3 to 6 business days depending on your pin code and local courier serviceability.",
      },
      {
        heading: "Protective Packaging",
        body: "Every Crunch & Clove pouch is sealed to lock in crispness and cushioned inside outer shipping cartons to prevent crushing during transit.",
      },
    ]),
  },
  {
    slug: "returns",
    eyebrow: "Customer Care",
    title: "Returns & Refunds",
    summary: "Our commitment to freshness and swift resolution if an order arrives damaged.",
    sectionsJson: JSON.stringify([
      {
        heading: "Eligibility for Replacement or Refund",
        body: "Because our products are perishable food items, opened pouches cannot be returned. However, if your order arrives damaged, tampered with, or incorrect, we will replace it or issue a full refund.",
      },
      {
        heading: "Reporting Window",
        body: "Please share your order number and clear photographs of the outer box and inner pouches within 48 hours of delivery via our contact page.",
      },
      {
        heading: "Refund Processing",
        body: "Approved refunds are returned to the original payment method within 5 to 7 business days after verification.",
      },
    ]),
  },
  {
    slug: "privacy",
    eyebrow: "Legal & Privacy",
    title: "Privacy Policy",
    summary: "How we collect, protect, and use information shared with Crunch & Clove.",
    sectionsJson: JSON.stringify([
      {
        heading: "Information We Collect",
        body: "We collect only the details necessary to process inquiries and fulfill orders—such as your name, email address, phone number, and delivery address.",
      },
      {
        heading: "How Your Data Is Used",
        body: "Your contact and shipping details are used solely to communicate order updates, provide customer support, and arrange deliveries through our logistics partners.",
      },
      {
        heading: "Data Security & Storage",
        body: "We do not sell or rent customer information to third parties. Payment transactions are handled by encrypted payment partners rather than stored on our servers.",
      },
    ]),
  },
  {
    slug: "terms",
    eyebrow: "Legal & Terms",
    title: "Terms & Conditions",
    summary: "Guidelines for browsing, ordering, and engaging with Crunch & Clove by Elite Bazaar.",
    sectionsJson: JSON.stringify([
      {
        heading: "Product Information",
        body: "We strive to represent weights, ingredients, and packaging accurately. Natural variations in cashew kernel colour and size occur across harvests.",
      },
      {
        heading: "Orders & Pricing",
        body: "All orders are subject to batch availability. Applicable taxes and shipping fees are shown clearly prior to final payment confirmation.",
      },
      {
        heading: "Intellectual Property",
        body: "The Crunch & Clove name, crest, and storefront content belong to Elite Bazaar and may not be reproduced without written permission.",
      },
    ]),
  },
];

async function main() {
  console.log("Seeding Crunch & Clove initial catalog (idempotent)...");

  // 1. Categories
  const categoryMap = new Map<CategorySlug, string>();
  for (const slug of Object.keys(CATEGORY_LABELS) as CategorySlug[]) {
    const meta = CATEGORY_META[slug];
    const cat = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: {
        name: CATEGORY_LABELS[slug],
        slug,
        description: meta.description,
        image: meta.image,
        accentColor: meta.accentColor,
        sortOrder: meta.sortOrder,
        isActive: true,
        showOnHomepage: true,
      },
    });
    categoryMap.set(slug, cat.id);
  }

  // 2. Products, primary images, and draft variants (null price, 0 stock)
  for (const item of CATALOG_PRODUCTS) {
    const categoryId = categoryMap.get(item.category);
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({
      where: { slug: item.slug },
      include: { images: true },
    });

    const product = existing
      ? existing
      : await prisma.product.create({
          data: {
            name: item.name,
            slug: item.slug,
            shortDescription: item.tagline,
            description: item.description,
            ingredients: item.ingredients,
            allergenInfo: item.allergenInfo,
            spiceLevel: item.spice,
            accentColor: item.accent,
            status: ProductStatus.DRAFT,
            isFeatured: true,
            isBestSeller: item.tag === "Bestseller",
            categoryId,
          },
          include: { images: true },
        });

    if (product.images.length === 0) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: item.image,
          alt: item.name,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }

    for (const v of item.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          productId: product.id,
          sku: v.sku,
          weightGrams: v.weightGrams,
          price: null,
          compareAtPrice: null,
          stock: 0,
          lowStockLimit: 5,
          isActive: false,
        },
      });
    }
  }

  // 3. Homepage Banners (only seed if Banner table is empty)
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({ data: INITIAL_BANNERS });
  }

  // 4. Default Store Settings
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.storeSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  // 5. Initial Content Pages
  for (const page of INITIAL_CONTENT_PAGES) {
    await prisma.contentPage.upsert({
      where: { slug: page.slug },
      update: {},
      create: {
        slug: page.slug,
        eyebrow: page.eyebrow,
        title: page.title,
        summary: page.summary,
        sectionsJson: page.sectionsJson,
        isPublished: true,
      },
    });
  }

  console.log("Seed completed cleanly without overwriting existing records or inventing prices/stock.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

