import { CURRENCY } from "@/lib/stripe/config";
import type { StripeProduct } from "@/lib/stripe/products";

export const MAX_FEATURED_PRODUCTS = 4;

export type CatalogProduct = Omit<StripeProduct, "defaultPrice"> & {
  defaultPrice: NonNullable<StripeProduct["defaultPrice"]>;
};

export function retailProducts(products: StripeProduct[]): CatalogProduct[] {
  return products.filter((product): product is CatalogProduct =>
    product.defaultPrice?.currency.toUpperCase() === CURRENCY
  );
}

export function searchCatalog(products: CatalogProduct[], query: string, sort: string) {
  const clean = (value: string) => value.normalize("NFKC").toLowerCase();
  const terms = clean(query).trim().split(/\s+/).filter(Boolean);
  const matches = products.filter((product) => {
    const searchText = clean([
      product.name, product.description, product.metadata.sku, product.metadata.SKU, product.metadata.article_number,
    ].filter(Boolean).join(" "));
    return terms.every((term) => searchText.includes(term));
  });
  if (sort === "price-asc") return matches.sort((a, b) => a.defaultPrice.unitAmount - b.defaultPrice.unitAmount);
  if (sort === "price-desc") return matches.sort((a, b) => b.defaultPrice.unitAmount - a.defaultPrice.unitAmount);
  return matches;
}
