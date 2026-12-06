"use client";

import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { useCart } from "@/components/cart/cart-provider";
import type { ValidLocale } from "@/i18n/config";
import type { CatalogProduct } from "@/lib/catalog";
import styles from "./home.module.css";

function productImage(product: CatalogProduct) {
  return product.images[0] ?? "";
}

function price(product: CatalogProduct, lang: ValidLocale, amount = product.defaultPrice.unitAmount) {
  return new Intl.NumberFormat(lang === "sv" ? "sv-SE" : "en-GB", {
    style: "currency",
    currency: product.defaultPrice.currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount / 100);
}

function HeroPrice({ product, lang, compact }: { product: CatalogProduct; lang: ValidLocale; compact?: boolean }) {
  const reference = product.defaultPrice.saleReferenceAmount;
  const sv = lang === "sv";

  return (
    <span className={styles.price}>
      {compact ? <b>{price(product, lang)}</b> : <>
        <strong>{price(product, lang)}</strong>
        <span>{sv ? "inkl. moms" : "incl. VAT"}</span>
      </>}
      {reference !== undefined && <>
        <span className={styles.campaignBadge}>{sv ? "Kampanj" : "Sale"}</span>
        <small className={styles.campaignReference}>
          {sv ? "Tidigare lägsta pris" : "Previous lowest price"}{" "}<s>{price(product, lang, reference)}</s>
        </small>
      </>}
    </span>
  );
}

function AddProduct({ product, label, lang, compact }: {
  product: CatalogProduct; label: string; lang: ValidLocale; compact?: "always" | "mobile";
}) {
  const cart = useCart();
  if (product.stockAvailable === 0) return <span>{lang === "sv" ? "Slut i lager" : "Out of stock"}</span>;
  return (
    <button type="button" className={styles.primary} data-compact={compact}
      aria-label={compact ? `${label} – ${product.name}` : undefined} onClick={() => {
      cart.addItem({
        id: product.id,
        name: product.name,
        description: product.description ?? "",
        price: product.defaultPrice.unitAmount / 100,
        priceId: product.defaultPrice.id,
        packageLabel: product.defaultPrice.label ?? undefined,
        image: productImage(product),
        quantity: 1,
      });
      cart.setCartOpen(true);
    }}>
      {compact !== "always" && <span className={compact === "mobile" ? styles.buyLabel : undefined}>{label}</span>}
      {compact && <Plus size={20} aria-hidden="true" className={compact === "mobile" ? styles.mobilePlus : undefined} />}
    </button>
  );
}

function ProductPhoto({ product, sizes }: { product: CatalogProduct; sizes: string }) {
  const src = productImage(product);
  return src ? <Image src={src} alt="" fill sizes={sizes} className={styles.productImage} /> : null;
}

const rotations = [[0], [14, -14], [18, 6, -18], [18, 6, -6, -18]];
const swatches = [
  ["#F26B1D", "#F4ECE3"],
  ["#D29258", "#F0E7DF"],
  ["#8D8B88", "#EAE6E1"],
  ["#C46A37", "#F6E3D3"],
];

export function ProductFan({ products, lang }: { products: CatalogProduct[]; lang: ValidLocale }) {
  const [active, setActive] = useState(0);
  const links = useRef<Array<HTMLAnchorElement | null>>([]);
  const sv = lang === "sv";
  const angles = rotations[products.length - 1] ?? rotations[3];

  return (
    <div className={styles.fan} aria-label={sv ? "Utvalda produkter" : "Featured products"}
      data-count={products.length}>
      {products.map((product, index) => {
        const isActive = index === active;
        const href = localizedPath(lang, `/products/${product.id}`);
        const [accent, backdrop] = swatches[index];
        const style = {
          "--card-accent": accent,
          "--card-backdrop": backdrop,
          "--card-rotation": `${angles[index]}deg`,
          "--card-layer": isActive ? 10 : index + 1,
        } as CSSProperties;

        return (
          <article key={product.id} className={styles.fanCard} style={style} data-active={isActive} data-right={angles[index] < 0}>
            {isActive ? (
              <>
                <Link href={href} className={styles.productPicture} tabIndex={-1} aria-hidden="true">
                  <ProductPhoto product={product} sizes="(max-width: 720px) 65vw, 300px" />
                </Link>
                <div>
                  <h2><Link href={href} ref={(link) => { links.current[index] = link; }}>{product.name}</Link></h2>
                  {product.description && <p className={styles.productDescription}>{product.description}</p>}
                </div>
                <HeroPrice product={product} lang={lang} />
                <div className={styles.purchase}>
                  <AddProduct product={product} lang={lang} label={sv ? "Lägg i varukorgen" : "Add to cart"} />
                  <Link href={href} className={styles.outline}>{sv ? "Läs mer" : "Details"}</Link>
                </div>
                <Link href={localizedPath(lang, "/resellers/login")} className={styles.catalog}>
                  <strong>{sv ? "Återförsäljare?" : "Reseller?"}</strong> {sv ? "Katalogpris" : "Catalog pricing"}
                </Link>
              </>
            ) : (
              <button type="button" aria-label={`${sv ? "Visa" : "Show"} ${product.name}`} className={styles.spine}
                onClick={(event) => {
                  setActive(index);
                  if (event.detail === 0) window.requestAnimationFrame(() => links.current[index]?.focus());
                }}>
                <span>{product.name}</span>
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function MobileFeaturedProduct({ product, lang }: { product: CatalogProduct; lang: ValidLocale }) {
  const href = localizedPath(lang, `/products/${product.id}`);
  const sv = lang === "sv";

  return (
    <article className={styles.mobileFeatured}>
      <Link href={href} className={styles.mobileFeaturedLink}>
        <span className={styles.mobileFeaturedPhoto}><ProductPhoto product={product} sizes="76px" /></span>
        <span className={styles.mobileFeaturedCopy}>
          {product.defaultPrice.saleReferenceAmount === undefined &&
            <span className={styles.mobileFeaturedBadge}>{sv ? "Utvald" : "Featured"}</span>}
          <strong>{product.name}</strong>
          <HeroPrice product={product} lang={lang} compact />
        </span>
      </Link>
      <AddProduct product={product} lang={lang} label={sv ? "Lägg i varukorgen" : "Add to cart"} compact="always" />
    </article>
  );
}

export function HomeProductGrid({ products, lang, featured, mobileCarousel }: {
  products: CatalogProduct[];
  lang: ValidLocale;
  featured?: boolean;
  mobileCarousel?: boolean;
}) {
  return (
    <div className={mobileCarousel ? `${styles.productGrid} ${styles.mobileCarousel}` : styles.productGrid}>
      {products.map((product, index) => {
        const href = localizedPath(lang, `/products/${product.id}`);
        return (
          <article className={styles.gridCard} key={product.id} data-featured={featured && index === 0 ? "true" : undefined}
            style={{ "--card-backdrop": swatches[index % swatches.length][1] } as CSSProperties}>
            <Link href={href} className={styles.productPicture} tabIndex={-1} aria-hidden="true">
              <ProductPhoto product={product} sizes={mobileCarousel ? "(max-width: 720px) 180px, 250px" : "(max-width: 720px) 46vw, (max-width: 1070px) 33vw, 250px"} />
              {featured && index === 0 && <span className={styles.featuredBadge}>{lang === "sv" ? "Utvald" : "Featured"}</span>}
            </Link>
            <h3><Link href={href}>{product.name}</Link></h3>
            {product.description && <p className={styles.productDescription}>{product.description}</p>}
            <div className={styles.gridPurchase}>
              <strong>{price(product, lang)}</strong>
              <AddProduct product={product} lang={lang} label={lang === "sv" ? "Köp" : "Buy"} compact={mobileCarousel ? "mobile" : undefined} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
