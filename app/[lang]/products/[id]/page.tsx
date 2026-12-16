import { notFound } from "next/navigation";
import { readProductBrand } from "@/lib/product-brands";
import { readProductChapters } from "@/lib/read-product-chapters";
import { ProductDetails } from "@/components/products/product-details";
import { StructuredData } from "@/components/structured-data";
import { getProduct, getProductPackages, getProducts } from "@/lib/stripe/products";
import type { ValidLocale } from "@/i18n/config";
import { getProductMetadata } from "@/lib/supabase/products";
import { bricolage } from "@/lib/fonts";
import { canonicalOrigin, productSeoDefaults, publicPageUrl, storefrontMetadata } from "@/lib/storefront-seo";
import styles from "@/components/products/product-details.module.css";

interface ProductPageProps {
  params: Promise<{
    lang: ValidLocale;
    id: string;
  }>;
}

export async function generateMetadata({ params: routeParams }: ProductPageProps) {
  const { lang, id } = await routeParams;
  const product = await getProduct(id);
  if (!product) notFound();
  return storefrontMetadata(lang, `/products/${id}`, productSeoDefaults(lang, product));
}

export default async function ProductPage({
  params: routeParams,
}: ProductPageProps) {
  const { lang, id } = await routeParams;
  const product = await getProduct(id);
  if (!product) notFound();

  const [allProducts, metadata, packages, brand, chapters] = await Promise.all([
    getProducts(),
    getProductMetadata(id, lang),
    getProductPackages(product),
    product.brandId ? readProductBrand(product.brandId) : null,
    readProductChapters(id, lang),
  ]);
  const series = product.metadata.series;
  const related = allProducts.filter((other) =>
    other.id !== id && (!series || other.metadata.series === series)
  ).slice(0, 4);
  const url = publicPageUrl(lang, `/products/${id}`);
  const sku = product.metadata.sku || product.metadata.SKU || product.metadata.article_number;

  return (
    <div className={`${styles.product} ${bricolage.variable}`} data-storefront-product>
      {product.defaultPrice && product.images.length > 0 && <StructuredData data={{
        "@context": "https://schema.org", "@type": "Product", name: product.name,
        description: productSeoDefaults(lang, product).description,
        image: product.images.map((image) => new URL(image, canonicalOrigin()).href),
        sku,
        brand: { "@type": "Brand", name: brand?.name ?? "ScrapeRite" },
        offers: {
          "@type": "Offer", url, price: product.defaultPrice.unitAmount / 100,
          priceCurrency: product.defaultPrice.currency.toUpperCase(),
          availability: product.stockAvailable === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        },
      }} />}
      <ProductDetails key={id} brand={brand} chapters={chapters} product={product} packages={packages} metadata={metadata} related={related} lang={lang} />
    </div>
  );
}
