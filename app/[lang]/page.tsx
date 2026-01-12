import { HeroSection } from "@/components/hero/hero-section";
import { ProductShowcase } from "@/components/products/product-showcase";
import { GuideSection } from "@/components/guide/guide-section";
import { getDictionary } from "@/i18n/get-dictionary";
import type { ValidLocale } from "@/i18n/config";
import { locales } from "@/i18n/config";
import { TestimonialsSection } from "@/components/testimonials/testimonials-section";
import { FeaturedPosts } from "@/components/posts/featured-posts";
import { getProducts } from "@/lib/stripe/products";

interface HomePageProps {
  params: {
    lang: ValidLocale;
  };
}

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function HomePage({ params: { lang } }: HomePageProps) {
  const dict = await getDictionary(lang);
  const videoIds = ["29btpnq90OU", "eBUP5CdGnS0", "1U5N3rzKA0M", "0ieltFCu66E"];

  // Fetch products and find the Big Gripper (or use first available product)
  const products = await getProducts();

  // Try to find Big Gripper by name, or use the first product with a price
  const bigGripperProduct =
    products.find(
      (p) =>
        p.name.toLowerCase().includes("big gripper") ||
        p.name.toLowerCase().includes("gripper")
    ) ||
    products.find((p) => p.defaultPrice !== null) ||
    null;

  return (
    <>
      <HeroSection dict={dict.hero} product={bigGripperProduct} />
      <div className="relative z-10 bg-[#FFE566]">
        <ProductShowcase dict={dict.products} />
        <GuideSection dict={dict.guide} videos={videoIds} />
        <TestimonialsSection dict={dict.testimonials} />
        <ProductShowcase dict={dict.products} />
        <FeaturedPosts />
      </div>
    </>
  );
}
