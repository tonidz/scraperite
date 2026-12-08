import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { Search } from "lucide-react";
import { HomeProductGrid } from "@/components/home/home-products";
import styles from "@/components/home/home.module.css";
import type { ValidLocale } from "@/i18n/config";
import { retailProducts, searchCatalog } from "@/lib/catalog";
import { bricolage } from "@/lib/fonts";
import { getProducts } from "@/lib/stripe/products";

export default async function CollectionsPage({
  params: routeParams,
  searchParams: routeSearchParams,
}: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ q?: string | string[]; sort?: string | string[] }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  const sv = lang === "sv";
  const query = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 100) : "";
  const sort = searchParams.sort === "price-asc" || searchParams.sort === "price-desc" ? searchParams.sort : "";
  const products = searchCatalog(retailProducts(await getProducts()), query, sort);
  const productCount = sv
    ? products.length === 1 ? "1 produkt" : `${products.length} produkter`
    : products.length === 1 ? "1 product" : `${products.length} products`;
  const title = sv ? "Produkter" : "Products";
  const href = localizedPath(lang, "/collections");

  return (
    <section className={`${styles.home} ${bricolage.variable}`} data-storefront-catalog>
      <div className={`${styles.content} ${styles.catalogPage}`}>
        <nav className={styles.catalogBreadcrumb} aria-label={sv ? "Brödsmulor" : "Breadcrumb"}>
          <Link href={localizedPath(lang)}>{sv ? "Start" : "Home"}</Link>
          <span aria-hidden="true">/</span><span aria-current="page">{title}</span>
        </nav>
        <div className={styles.catalogHeading}>
          <h1>{sv ? "Plastskrapor och plastblad" : title}</h1>
          <p>{sv ? "Hitta en skrapa och plastblad från ScrapeRite för ytan du arbetar med." : "Find scrapers and plastic blades for the surface you’re working on."}</p>
        </div>
        <div className={styles.catalogToolbar}>
          <p>{productCount}</p>
          <form action={href} method="get" className={styles.catalogForm}>
            <label>
              <span className="sr-only">{sv ? "Sök produkter" : "Search products"}</span>
              <input name="q" type="search" maxLength={100} defaultValue={query}
                placeholder={sv ? "Produkt eller artikelnummer" : "Product or article number"} />
            </label>
            <label className={styles.catalogSort}>
              {sv ? "Sortera" : "Sort"}
              <select name="sort" defaultValue={sort}>
                <option value="">{sv ? "Utvalda" : "Featured"}</option>
                <option value="price-asc">{sv ? "Pris lågt till högt" : "Price low to high"}</option>
                <option value="price-desc">{sv ? "Pris högt till lågt" : "Price high to low"}</option>
              </select>
            </label>
            <button type="submit" className={styles.outline}><Search aria-hidden="true" size={16} />{sv ? "Visa" : "Show"}</button>
          </form>
        </div>
        {products.length > 0 ? <HomeProductGrid products={products} lang={lang} featured={!query && !sort} /> : (
          <div className={styles.catalogEmpty}>
            <p>{query ? (sv ? "Inga produkter matchar din sökning." : "No products match your search.")
              : (sv ? "Sortimentet visas här när produkter finns tillgängliga." : "Available products will appear here.")}</p>
            {query && <Link className={styles.outline} href={href}>{sv ? "Visa alla produkter" : "See all products"}</Link>}
          </div>
        )}
      </div>
    </section>
  );
}

export const generateMetadata = staticPageMetadata("/collections");
