export type CategorySlug = "chilli" | "pepper" | "plain" | "toasted";

export type CatalogVariant = {
  sku: string;
  weightGrams: number;
  label: string;
  price: number | null;
};

export type CatalogProduct = {
  slug: string;
  category: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  ingredients: string;
  allergenInfo: string;
  tag: string;
  accent: string;
  spice: 0 | 1 | 2 | 3;
  image: string;
  variants: CatalogVariant[];
};

export const CATEGORY_LABELS: Record<CategorySlug, string> = {
  chilli: "Chilli Cashews",
  pepper: "Pepper Cashews",
  plain: "Plain Cashews",
  toasted: "Toasted Cashews",
};

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    slug: "chilli-dry-roasted-cashews",
    category: "chilli",
    name: "Chilli Dry Roasted Cashews",
    tagline: "Boldly spiced. Perfectly roasted.",
    description:
      "Whole W240 cashews slow-roasted in small batches without excess oil, finished with vibrant crushed red chilli and warm aromatic spices for a lingering, crisp finish.",
    ingredients: "Whole Cashew Nuts (92%), Red Chilli Seasoning, Sea Salt, Spice Extracts.",
    allergenInfo: "Contains tree nuts (cashews). Packed in a facility that handles other tree nuts.",
    tag: "Bestseller",
    accent: "#E53935",
    spice: 3,
    image:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=1000&q=85",
    variants: [
      { sku: "CC-CHL-100", weightGrams: 100, label: "100 g pouch", price: null },
      { sku: "CC-CHL-200", weightGrams: 200, label: "200 g pouch", price: null },
      { sku: "CC-CHL-500", weightGrams: 500, label: "500 g reserve", price: null },
    ],
  },
  {
    slug: "pepper-cashews",
    category: "pepper",
    name: "Pepper Cashews",
    tagline: "A peppery delight.",
    description:
      "Hand-selected whole cashews lightly toasted and coated in freshly cracked Tellicherry black pepper and fine sea salt for a clean, aromatic bite.",
    ingredients: "Whole Cashew Nuts (94%), Cracked Black Pepper, Sea Salt.",
    allergenInfo: "Contains tree nuts (cashews). Packed in a facility that handles other tree nuts.",
    tag: "Popular",
    accent: "#B8B0A6",
    spice: 2,
    image:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1000&q=85",
    variants: [
      { sku: "CC-PEP-100", weightGrams: 100, label: "100 g pouch", price: null },
      { sku: "CC-PEP-200", weightGrams: 200, label: "200 g pouch", price: null },
      { sku: "CC-PEP-500", weightGrams: 500, label: "500 g reserve", price: null },
    ],
  },
  {
    slug: "plain-cashews",
    category: "plain",
    name: "Plain Cashews",
    tagline: "Simply wholesome.",
    description:
      "Naturally sweet, creamy, Grade-A whole cashews carefully graded and gently dried to preserve their pure flavour and delicate crunch.",
    ingredients: "100% Whole Cashew Nuts.",
    allergenInfo: "Contains tree nuts (cashews).",
    tag: "Classic",
    accent: "#5C7CFA",
    spice: 0,
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1000&q=85",
    variants: [
      { sku: "CC-PLN-100", weightGrams: 100, label: "100 g pouch", price: null },
      { sku: "CC-PLN-200", weightGrams: 200, label: "200 g pouch", price: null },
      { sku: "CC-PLN-500", weightGrams: 500, label: "500 g reserve", price: null },
    ],
  },
  {
    slug: "toasted-cashews",
    category: "toasted",
    name: "Toasted Cashews",
    tagline: "Golden crunch in every bite.",
    description:
      "Evenly slow-toasted to a warm amber hue with just a whisper of sea salt, unlocking rich nutty depth and an unmistakable crisp snap.",
    ingredients: "Whole Cashew Nuts (98.5%), Fine Sea Salt.",
    allergenInfo: "Contains tree nuts (cashews).",
    tag: "Premium",
    accent: "#D4AF37",
    spice: 0,
    image:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85",
    variants: [
      { sku: "CC-TST-100", weightGrams: 100, label: "100 g pouch", price: null },
      { sku: "CC-TST-200", weightGrams: 200, label: "200 g pouch", price: null },
      { sku: "CC-TST-500", weightGrams: 500, label: "500 g reserve", price: null },
    ],
  },
];

export function getProductBySlug(slug: string): CatalogProduct | undefined {
  return CATALOG_PRODUCTS.find((p) => p.slug === slug);
}

