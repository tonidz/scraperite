"use client";

import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { CreditCard, Store, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import type { ValidLocale } from "@/i18n/config";
import type { ProductBrand } from "@/lib/product-brands";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_OPTIONS } from "@/lib/stripe/config";
import type { ProductPackage, StripeProduct } from "@/lib/stripe/products";
import type { ProductMetadata } from "@/lib/supabase/products";
import styles from "./product-details.module.css";

interface ProductDetailsProps {
  product: StripeProduct;
  brand: ProductBrand | null;
  packages: ProductPackage[];
  related: StripeProduct[];
  metadata: ProductMetadata | null;
  lang: ValidLocale;
}

export function ProductDetails({ product, brand, packages, related, metadata, lang }: ProductDetailsProps) {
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
  const amounts = (amount: number, currency = "sek") => new Intl.NumberFormat(sv ? "sv-SE" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount / 100);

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

  const links = [
    { id: "story", label: sv ? "Berättelsen" : "The story" },
    { id: "sa-funkar", label: sv ? "Så funkar det" : "How it works" },
    { id: "ytor", label: sv ? "Ytor" : "Surfaces" },
    { id: "byta", label: sv ? "Hållare & återvinning" : "Holders & recycling" },
  ];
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
            {image && (
              <div className={styles.mainImage}>
                <Image src={image} alt={title} fill priority sizes="(max-width: 720px) 100vw, 55vw" />
              </div>
            )}
            {related.length > 0 && (
              <div className={styles.related}>
                <strong>{product.metadata.series ? (sv ? "Fler i serien" : "More from this series") :
                  (sv ? "Fler produkter" : "More products")}</strong>
                <ul>
                  {related.map((item) => (
                    <li key={item.id}><Link href={localizedPath(lang, `/products/${item.id}`)}>{item.name}</Link></li>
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
                {brand.logo_url ? <Image src={brand.logo_url} alt={brand.name} width={118} height={48}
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
                {soldOut ? <p>{sv ? "Slut i lager" : "Out of stock"}</p> : <div className={styles.buyActions}>
                  <div className={styles.quantity} role="group" aria-label={text.count}>
                    <button type="button" aria-label={text.less} disabled={purchaseQuantity <= 1}
                      onClick={() => setQuantity(Math.max(1, purchaseQuantity - 1))}>−</button>
                    <output aria-live="polite">{purchaseQuantity}</output>
                    <button type="button" aria-label={text.more} disabled={purchaseQuantity >= maxQuantity}
                      onClick={() => setQuantity(purchaseQuantity + 1)}>+</button>
                  </div>
                  <button type="button" className={styles.buy} ref={buyButton} onClick={addToCart}>{text.add}</button>
                </div>}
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

      <section id="story" className={styles.storyChapter}>
        <div className={styles.container}>
          <h2>{sv ? "Ett blad för jobbet." : "A blade for the job."}</h2>
          <p>{sv ? "Etiketter, färg och andra rester kan sitta hårt. Ett plastblad hjälper dig att komma åt längs kanter och på släta ytor." :
            "Labels, paint and other residue can be hard to remove. A plastic blade lets you reach along edges and across smooth surfaces."}</p>
        </div>
      </section>
      <section id="sa-funkar" className={styles.storyChapter}>
        <div className={styles.container}>
          <h2>{sv ? "Så funkar det" : "How it works"}</h2>
          <p>{(product.catalogDescriptionEdited ? product.description : metadata?.description) || (sv
            ? "Välj rätt blad för materialet och prova på en undanskymd yta först."
            : "Choose the right blade for the material and try it on an inconspicuous spot first.")}</p>
        </div>
      </section>
      <section id="ytor" className={`${styles.storyChapter} ${styles.darkChapter}`}>
        <div className={styles.container}>
          <h2>{sv ? "Hemma, i bilen och i verkstaden." : "At home, in the car and in the workshop."}</h2>
          <p>{sv ? "Se vilka blad som passar för olika ytor och jobb." : "Find suitable blades for different surfaces and jobs."}</p>
          <Link href={localizedPath(lang, "/use-cases")}>{sv ? "Se användningsområden" : "See applications"}</Link>
        </div>
      </section>
      <section id="byta" className={styles.storyChapter}>
        <div className={styles.container}>
          <h2>{sv ? "Hållare & återvinning" : "Holders & recycling"}</h2>
          <p>{sv ? "Se bladguiden för att välja rätt hållare. Sortera förpackning och använda blad enligt anvisningarna där du bor." :
            "See the blade guide to choose the right holder. Follow local instructions for disposing of packaging and used blades."}</p>
          <Link href={localizedPath(lang, "/blade-guide")}>{sv ? "Öppna bladguiden" : "Open the blade guide"}</Link>
        </div>
      </section>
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
