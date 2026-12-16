"use client";

import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { CreditCard, Store, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { analyticsCurrency, analyticsReadyEvent, roundMoney, trackAnalyticsEvent } from "@/lib/analytics";
import { useCart } from "@/components/cart/cart-provider";
import type { ValidLocale } from "@/i18n/config";
import { readProductPackageMeasurements } from "@/lib/product-package-measurements";
import type { ProductBrand } from "@/lib/product-brands";
import { defaultProductChapters, productChapters, type ProductChapter } from "@/lib/product-chapters";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_OPTIONS } from "@/lib/stripe/config";
import type { ProductPackage, StripeProduct } from "@/lib/stripe/products";
import type { ProductMetadata } from "@/lib/supabase/products";
import styles from "./product-details.module.css";

interface ProductDetailsProps {
  product: StripeProduct;
  brand: ProductBrand | null;
  chapters: ProductChapter[];
  packages: ProductPackage[];
  related: StripeProduct[];
  metadata: ProductMetadata | null;
  lang: ValidLocale;
}

export function ProductDetails({ product, brand, chapters, packages, related, metadata, lang }: ProductDetailsProps) {
  const cart = useCart();
  const sv = lang === "sv";
  const [packageId, setPackageId] = useState(packages[0]?.id);
  const [quantity, setQuantity] = useState(1);
  const [showQuickBuy, setShowQuickBuy] = useState(false);
  const buyButton = useRef<HTMLButtonElement>(null);
  const currentPackage = packages.find((pack) => pack.id === packageId) ?? packages[0];
  const soldOut = product.stockAvailable === 0;
  const maxQuantity = product.stockAvailable ?? Number.MAX_SAFE_INTEGER;
  const purchaseQuantity = Math.min(quantity, maxQuantity);
  const title = product.catalogNameEdited ? product.name : metadata?.title || product.name;
  const image = product.images[0];
  const specifications = Object.entries(metadata?.specifications ?? {});
  const { length, width, height, weight } = readProductPackageMeasurements(product);
  const formatMeasurement = new Intl.NumberFormat(sv ? "sv-SE" : "en-GB", { maximumFractionDigits: 2 });
  if (length !== null && width !== null && height !== null) {
    const dimensions = [length, width, height].map((value) => formatMeasurement.format(value)).join(" × ");
    specifications.push([sv ? "Förpackningsmått (L × B × H)" : "Pack dimensions (L × W × H)", `${dimensions} mm`]);
  }
  if (weight !== null) {
    specifications.push([sv ? "Vikt inklusive förpackning" : "Weight including packaging", `${formatMeasurement.format(weight)} g`]);
  }
  const amounts = (amount: number, currency = "sek") => new Intl.NumberFormat(sv ? "sv-SE" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount / 100);

  const viewedItem = useRef("");
  useEffect(() => {
    if (!currentPackage) return;
    const key = `${product.id}:${currentPackage.id}`;
    const send = () => {
      if (viewedItem.current === key) return;
      const price = roundMoney(currentPackage.amount / 100);
      const sent = trackAnalyticsEvent("view_item", {
        currency: analyticsCurrency,
        value: price,
        items: [{
          item_id: product.id,
          item_name: product.name,
          item_brand: brand?.name || "ScrapeRite",
          ...(product.metadata.series ? { item_category: product.metadata.series } : {}),
          ...(currentPackage.label ? { item_variant: currentPackage.label } : {}),
          price,
          quantity: 1,
          index: 0,
        }],
      });
      if (sent) viewedItem.current = key;
    };
    send();
    window.addEventListener(analyticsReadyEvent, send);
    return () => window.removeEventListener(analyticsReadyEvent, send);
  }, [brand?.name, currentPackage, product.id, product.metadata.series, product.name]);

  useEffect(() => {
    const button = buyButton.current;
    if (!button || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowQuickBuy(!entry.isIntersecting && entry.boundingClientRect.bottom <= 64);
    }, { rootMargin: "-64px 0px 0px", threshold: 0 });
    observer.observe(button);
    return () => observer.disconnect();
  }, [soldOut]);

  function addToCart() {
    if (!currentPackage || soldOut) return;
    cart.addItem({
      id: product.id,
      name: product.name,
      description: product.description ?? "",
      image: image ?? "",
      price: currentPackage.amount / 100,
      priceId: currentPackage.id,
      packageLabel: currentPackage.label ?? undefined,
      quantity: purchaseQuantity,
    });
    cart.setCartOpen(true);
  }

  const chapterDefaults = defaultProductChapters(lang,
    product.catalogDescriptionEdited ? product.description : metadata?.description);
  const links: { id: string; label: string }[] = productChapters.map(chapter => ({ id: chapter.id, label: chapter[lang] }));
  if (specifications.length) links.push({ id: "data", label: sv ? "Teknisk data" : "Specifications" });

  const text = sv ? {
    package: "Förpackning", defaultPackage: "Standard", count: "Antal", less: "Minska antal",
    more: "Öka antal", add: "Lägg i varukorgen", soldOut: "Produkten går inte att beställa just nu.",
  } : {
    package: "Pack size", defaultPackage: "Standard", count: "Quantity", less: "Decrease quantity",
    more: "Increase quantity", add: "Add to cart", soldOut: "This product is unavailable to order.",
  };

  return (
    <>
      <div className={styles.hero}>
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.media}>
            <nav className={styles.breadcrumbs} aria-label={sv ? "Brödsmulor" : "Breadcrumb"}>
              <ol>
                <li><Link href={localizedPath(lang)}>{sv ? "Start" : "Home"}</Link></li>
                <li><span aria-hidden="true">/</span><Link href={localizedPath(lang, "/collections")}>{sv ? "Produkter" : "Products"}</Link></li>
                <li><span aria-hidden="true">/</span><span aria-current="page">{title}</span></li>
              </ol>
            </nav>
            {image && (
              <div className={styles.mainImage}>
                <Image src={image} alt={title} fill priority sizes="(max-width: 720px) 100vw, 55vw" />
              </div>
            )}
            {related.length > 0 && (
              <div className={styles.related}>
                <h2>{product.metadata.series ? (sv ? "Fler blad i serien" : "More from this blade series") :
                  (sv ? "Fler produkter" : "More products")}</h2>
                <ul>
                  {related.map((item) => (
                    <li key={item.id}>
                      <Link href={localizedPath(lang, `/products/${item.id}`)}>
                        {item.images[0] && <Image src={item.images[0]} alt="" width={50} height={50} className={styles.relatedImage} />}
                        <span className={styles.relatedCopy}>
                          <strong>{item.name}</strong>
                          {item.defaultPrice?.label && <small>{item.defaultPrice.label}</small>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className={styles.info}>
              <details>
                <summary><Truck size={20} aria-hidden="true" /> {sv ? "Frakt" : "Shipping"}</summary>
                <div>
                  <p>{sv ? "Standardfrakt" : "Standard shipping"} {amounts(SHIPPING_OPTIONS[0].amount)}.</p>
                  <p>{sv ? "Fri frakt från" : "Free shipping from"} {amounts(FREE_SHIPPING_THRESHOLD)}.</p>
                </div>
              </details>
              <details>
                <summary><CreditCard size={20} aria-hidden="true" /> Stripe</summary>
                <div>{sv ? "Betala i Stripe. Öppna ditt kvitto från Mina order." : "Pay with Stripe. Open your receipt from My orders."}</div>
              </details>
              <details>
                <summary><Store size={20} aria-hidden="true" /> {sv ? "ÅF" : "Resellers"}</summary>
                <div><Link href={localizedPath(lang, "/resellers/login")}>{sv ? "Logga in för återförsäljarpriser" : "Sign in for reseller prices"}</Link></div>
              </details>
            </div>
          </div>
          <div className={styles.buyPanel}>
            {brand ? (
              <div className={styles.brandTag}>
                {brand.logo_url ? <Image src={brand.logo_url} alt={brand.logo_url === "/scraperite-logo.svg" ? "Skraparätt" : brand.name} width={118} height={48}
                  className="h-12 w-[118px] object-contain" unoptimized /> : brand.name}
              </div>
            ) : <Link href={localizedPath(lang)} className={styles.brandTag}><BrandLogo width={118} /></Link>}
            <h1>{title}</h1>
            {product.description && <p>{product.description}</p>}
            <a href="#story" className={styles.storyLink}>{sv ? "Läs hela berättelsen" : "Read the story"}</a>
            {currentPackage ? (
              <>
                <div className={styles.price}>
                  <strong>{amounts(currentPackage.amount, currentPackage.currency)}</strong>
                  <span>{sv ? "inkl. moms" : "incl. VAT"}</span>
                  {currentPackage.saleReferenceAmount !== undefined && (
                    <>
                      <span className={styles.campaignBadge}>{sv ? "Kampanjpris" : "Sale price"}</span>
                      <span className={styles.referencePrice}>
                        {sv ? "Tidigare lägsta pris" : "Previous lowest price"}{" "}
                        <s>{amounts(currentPackage.saleReferenceAmount, currentPackage.currency)}</s>
                      </span>
                    </>
                  )}
                </div>
                {!soldOut && packages.length > 1 && (
                  <fieldset>
                    <legend>{text.package}</legend>
                    <div className={styles.packageChoices}>
                      {packages.map((pack) => (
                        <label key={pack.id}>
                          <input type="radio" name="pack" checked={pack.id === currentPackage.id}
                            onChange={() => setPackageId(pack.id)} />
                          <span>{pack.label ?? text.defaultPackage}</span>
                          <small>{amounts(pack.amount, pack.currency)}</small>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                {soldOut ? <p>{sv ? "Slut i lager" : "Out of stock"}</p> : (
                  <>
                    <div className={styles.buyActions}>
                      <div className={styles.quantity} role="group" aria-label={text.count}>
                        <button type="button" aria-label={text.less} disabled={purchaseQuantity <= 1}
                          onClick={() => setQuantity(Math.max(1, purchaseQuantity - 1))}>−</button>
                        <output aria-live="polite">{purchaseQuantity}</output>
                        <button type="button" aria-label={text.more} disabled={purchaseQuantity >= maxQuantity}
                          onClick={() => setQuantity(purchaseQuantity + 1)}>+</button>
                      </div>
                      <button type="button" className={styles.buy} ref={buyButton} onClick={addToCart}>{text.add}</button>
                    </div>
                    <div className={styles.purchaseLogos} role="group" aria-label={sv ? "Betalning och leverans" : "Payment and delivery"}>
                      <Image src="/footer/apple-pay.svg" alt="Apple Pay" width={39} height={25} />
                      <Image src="/klarna.svg" alt="Klarna" width={36} height={36} />
                      <Image src="/footer/postnord.jpg" alt="PostNord" width={67} height={13} />
                    </div>
                  </>
                )}
              </>
            ) : <p>{text.soldOut}</p>}
            {metadata?.features && metadata.features.length > 0 && (
              <ul className={styles.features}>{metadata.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
            )}
          </div>
        </div>
      </div>

      <nav className={styles.storyNav} aria-label={sv ? "Om produkten" : "About the product"}>
        <div className={styles.container}>
          <div className={styles.chapterLinks}>{links.map((link) => <a key={link.id} href={`#${link.id}`}>{link.label}</a>)}</div>
          {showQuickBuy && currentPackage && !soldOut && (
            <div className={styles.quickBuy}>
              <strong>{amounts(currentPackage.amount * purchaseQuantity, currentPackage.currency)}</strong>
              <button type="button" className={styles.buy} onClick={addToCart}>{text.add}</button>
            </div>
          )}
        </div>
      </nav>

      {productChapters.map(({ id }, index) => {
        const chapter = chapters.find(item => item.chapter === id);
        const defaultCopy = chapterDefaults[id];
        const imageLayout = chapter?.image_url
          ? `${styles.storyWithImage}${index % 2 === 0 ? ` ${styles.imageLeft}` : ""}`
          : "";
        return (
          <section id={id} key={id} className={id === "ytor" ? `${styles.storyChapter} ${styles.darkChapter}` : styles.storyChapter}>
            <div className={`${styles.container} ${imageLayout}`}>
              <div className={styles.storyCopy}>
                <h2>{chapter?.heading ?? defaultCopy.heading}</h2>
                <p>{chapter?.body ?? defaultCopy.body}</p>
                {id === "ytor" && <Link href={localizedPath(lang, "/use-cases")}>{sv ? "Se användningsområden" : "See applications"}</Link>}
                {id === "byta" && <Link href={localizedPath(lang, "/blade-guide")}>{sv ? "Öppna bladguiden" : "Open the blade guide"}</Link>}
              </div>
              {chapter?.image_url && (
                <div className={styles.storyImage}>
                  <Image src={chapter.image_url} alt={chapter.image_alt ?? ""} unoptimized fill sizes="(max-width: 720px) 100vw, 45vw" />
                </div>
              )}
            </div>
          </section>
        );
      })}
      {specifications.length > 0 && (
        <section id="data" className={styles.storyChapter}>
          <div className={styles.container}>
            <h2>{sv ? "Teknisk data" : "Specifications"}</h2>
            <dl className={styles.specs}>{specifications.map(([name, value]) => (
              <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
            ))}</dl>
          </div>
        </section>
      )}
    </>
  );
}
