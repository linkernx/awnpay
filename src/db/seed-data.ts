import type { CategoryId } from "@/lib/config";

/**
 * Catalogue seeded once on first boot. Only two stores exist: FabriLife and Daraz.
 * FabriLife: exactly the 20 approved products (affiliate link = product URL + ?ref=LINKERNX10,
 * cashback = 2.5% of price — half of the 5% commission — rounded to the nearest ৳10).
 * Daraz: no deals; the admin adds them via Admin → Earn links.
 */

export const FABRILIFE_AFFILIATE_PARAM = "ref=LINKERNX10";

export const SEED_STORES = [
  {
    name: "FabriLife",
    slug: "fabrilife",
    websiteUrl: "https://fabrilife.com",
    affiliateParam: FABRILIFE_AFFILIATE_PARAM,
    commissionPercent: 5,
    brandColor: "#111827",
    logoUrl: "/store-logos/fabrilife.png",
    sortOrder: 1,
    descriptionEn: "Bangladeshi online clothing brand.",
    descriptionBn: "বাংলাদেশি অনলাইন পোশাক ব্র্যান্ড।",
  },
  {
    name: "Daraz",
    slug: "daraz",
    websiteUrl: "https://www.daraz.com.bd",
    affiliateParam: null,
    commissionPercent: null,
    brandColor: "#F85606",
    logoUrl: "/store-logos/daraz.png",
    sortOrder: 2,
    descriptionEn: "Online marketplace in Bangladesh.",
    descriptionBn: "বাংলাদেশের অনলাইন মার্কেটপ্লেস।",
  },
];

export type SeedProduct = {
  category: CategoryId;
  title: string;
  price: number;
  oldPrice: number | null;
  cashback: number;
  imageUrl: string;
  productUrl: string;
};

export const FABRILIFE_PRODUCTS: SeedProduct[] = [
  { category: "hoodies", title: "Mens Premium Urban Hoodie - LilyPad", price: 2149, oldPrice: 2800, cashback: 50, imageUrl: "https://fabrilife.com/products/6ae9bfc0bbd30-square.jpg?v=2", productUrl: "https://fabrilife.com/product/74307-mens-premium-urban-hoodie-lilypad" },
  { category: "hoodies", title: "Mens Premium Hoodie - Repoyard", price: 2190, oldPrice: 2900, cashback: 50, imageUrl: "https://fabrilife.com/products/6aefff7ce6ad0-square.jpg?v=2", productUrl: "https://fabrilife.com/product/74288-mens-premium-hoodie-repoyard" },
  { category: "hoodies", title: "Mens Premium Sweatshirt - Jedai", price: 1690, oldPrice: 2000, cashback: 40, imageUrl: "https://fabrilife.com/products/69146027f0545-square.jpg?v=2", productUrl: "https://fabrilife.com/product/73647-mens-premium-sweatshirt-jedai" },
  { category: "hoodies", title: "Mens Premium Hoodie - Driftstone", price: 2090, oldPrice: 2500, cashback: 50, imageUrl: "https://fabrilife.com/products/6937f40d7e7b8-square.jpg?v=2", productUrl: "https://fabrilife.com/product/73785-mens-premium-hoodie-driftstone" },
  { category: "hoodies", title: "Mens Premium Hoodie - Frost Echo", price: 2190, oldPrice: null, cashback: 50, imageUrl: "https://fabrilife.com/products/6afd87a705b32-square.jpeg?v=20", productUrl: "https://fabrilife.com/product/74287-mens-premium-hoodie-frost-echo" },
  { category: "hoodies", title: "Mens Premium Hoodie - Froid Neige", price: 1750, oldPrice: 2400, cashback: 40, imageUrl: "https://fabrilife.com/products/6ae99a17ef0c7-square.jpg?v=20", productUrl: "https://fabrilife.com/product/74289-mens-premium-hoodie-froid-neige" },
  { category: "hoodies", title: "Mens Premium Hoodie - Snow Circuit", price: 1790, oldPrice: 2450, cashback: 40, imageUrl: "https://fabrilife.com/products/6af02e71ee4f9-square.jpg?v=20", productUrl: "https://fabrilife.com/product/74436-mens-premium-hoodie-snow-circuit" },
  { category: "hoodies", title: "Mens Premium Hoodie - Winterbound", price: 1850, oldPrice: 2100, cashback: 50, imageUrl: "https://fabrilife.com/products/693a68ade658a-square.png?v=20", productUrl: "https://fabrilife.com/product/73787-mens-premium-hoodie-winterbound" },
  { category: "hoodies", title: "Mens Premium Hoodie - Air Black", price: 2090, oldPrice: 2600, cashback: 50, imageUrl: "https://fabrilife.com/products/6956896f2db42-square.jpg?v=20", productUrl: "https://fabrilife.com/product/73789-mens-premium-hoodie-air-black" },
  { category: "hoodies", title: "Mens Premium Hoodie - Metro Split", price: 1990, oldPrice: 2400, cashback: 50, imageUrl: "https://fabrilife.com/products/68e5e88b9c458-square.jpg?v=20", productUrl: "https://fabrilife.com/product/73604-mens-premium-hoodie-metro-split" },
  { category: "hoodies", title: "Mens Multi-Shades Hoodie - Maroon", price: 1690, oldPrice: 2000, cashback: 40, imageUrl: "https://fabrilife.com/products/657468008793a-square.jpg?v=20", productUrl: "https://fabrilife.com/product/72698-mens-multi-shades-hoodie-maroon" },
  { category: "hoodies", title: "Mens Multi-Shades Hoodie - Navy", price: 1690, oldPrice: 2000, cashback: 40, imageUrl: "https://fabrilife.com/products/6927eab73f701-square.jpg?v=20", productUrl: "https://fabrilife.com/product/72702-mens-multi-shades-hoodie-navy" },
  { category: "panjabi", title: "Mens Premium Panjabi - Darshan", price: 2490, oldPrice: 5500, cashback: 60, imageUrl: "https://fabrilife.com/products/69b55daf51411-square.jpg?v=20", productUrl: "https://fabrilife.com/product/74067-mens-premium-panjabi-darshan" },
  { category: "shirts", title: "Mens Premium Casual Shirt - Pinstripe", price: 1390, oldPrice: 1900, cashback: 30, imageUrl: "https://fabrilife.com/products/6a43577b45e77.jpg?v=20", productUrl: "https://fabrilife.com/product/74251-mens-premium-casual-shirt-pinstripe" },
  { category: "shirts", title: "Mens Premium Luxe Polo - Altius", price: 890, oldPrice: 1490, cashback: 20, imageUrl: "https://fabrilife.com/products/6ac35ee860c5e-square.jpg?v=20", productUrl: "https://fabrilife.com/product/74292-mens-premium-luxe-polo-altius" },
  { category: "pants", title: "Mens Denim Jeans - Indigo", price: 1690, oldPrice: 2200, cashback: 40, imageUrl: "https://fabrilife.com/products/651830ea2edad-square.png?v=20", productUrl: "https://fabrilife.com/product/72610-mens-denim-jeans-indigo" },
  { category: "pants", title: "Premium Cargo Pant [V Pocket] - Gray", price: 1890, oldPrice: 2590, cashback: 50, imageUrl: "https://fabrilife.com/products/66bca8b8eba11-square.jpg?v=20", productUrl: "https://fabrilife.com/product/73050-premium-cargo-pant-v-pocket-gray" },
  { category: "tshirts", title: "Mens Urban Edition Premium Full Sleeve T-shirt - Sophistication", price: 750, oldPrice: 980, cashback: 20, imageUrl: "https://fabrilife.com/products/65a9195b086d8-square.jpg?v=20", productUrl: "https://fabrilife.com/product/72780-mens-urban-edition-premium-full-sleeve-t-shirt-sophistication" },
  { category: "tshirts", title: "Mens Urban Edition Premium T-shirt - Live It Large", price: 750, oldPrice: 980, cashback: 20, imageUrl: "https://fabrilife.com/products/676a5e39e6686-square.png?v=20", productUrl: "https://fabrilife.com/product/73167-mens-urban-edition-premium-t-shirt-live-it-large" },
  { category: "tshirts", title: "Mens Premium T-Shirt - More", price: 649, oldPrice: 850, cashback: 20, imageUrl: "https://fabrilife.com/products/66c4ab5549a22-square.jpg?v=20", productUrl: "https://fabrilife.com/product/72986-mens-premium-t-shirt-more" },
];
