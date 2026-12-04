import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getProducts } from "@/lib/stripe/products";
import { isIndexableHost, publicPageUrl, staticSeoPages } from "@/lib/storefront-seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!await isIndexableHost()) return [];

  const products = await getProducts();
  const paths = [...Object.keys(staticSeoPages), ...products.map((product) => `/products/${product.id}`)];
  return paths.flatMap((path) => locales.map((lang) => ({ url: publicPageUrl(lang, path) })));
}
