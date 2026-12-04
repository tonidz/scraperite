import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import Link from "next/link";
import { Bug, Check, Droplet, Flame, Paintbrush, Sticker } from "lucide-react";
import { HomeHero, HomeTips } from "@/components/home/home-motion";
import { HomeProductGrid, ProductFan } from "@/components/home/home-products";
import styles from "@/components/home/home.module.css";
import { locales, type ValidLocale } from "@/i18n/config";
import { bricolage } from "@/lib/fonts";
import { SHIPPING_OPTIONS } from "@/lib/stripe/config";
import { retailProducts } from "@/lib/catalog";
import { DEFAULT_HERO_IMAGE, DEFAULT_LOGO, readHomeCopy, readSiteSettings, selectFeaturedProducts } from "@/lib/site-settings";
import { canonicalOrigin, publicPageUrl, staticPageMetadata } from "@/lib/storefront-seo";
import { getProducts } from "@/lib/stripe/products";
import { StructuredData } from "@/components/structured-data";

export const generateMetadata = staticPageMetadata("/");

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const tips = [
  { icon: Sticker, sv: "Klistermärken", en: "Stickers" },
  { icon: Droplet, sv: "Kåda", en: "Tree sap" },
  { icon: Bug, sv: "Insekter", en: "Insects" },
  { icon: Paintbrush, sv: "Färgstänk", en: "Paint splashes" },
  { icon: Flame, sv: "Fastbränt", en: "Burnt-on residue" },
];

export default async function HomePage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const [catalog, settings, copy] = await Promise.all([getProducts(), readSiteSettings(), readHomeCopy(lang)]);
  const products = retailProducts(catalog);
  const featured = selectFeaturedProducts(products, settings);
  const resellerApplicationHref = localizedPath(lang, "/resellers#ansok");
  const shopHref = featured[0] ? localizedPath(lang, `/products/${featured[0].id}`) : "#produkter";
  const standardShipping = SHIPPING_OPTIONS[0];

  return (
    <div className={`${styles.home} ${bricolage.variable}`} data-storefront-home>
      <StructuredData data={{
        "@context": "https://schema.org", "@type": "Organization", "@id": `${canonicalOrigin.origin}/#organization`,
        name: "ScrapeRite", legalName: "Verras AB", url: publicPageUrl("sv", "/"),
        logo: new URL(settings.logo_url ?? DEFAULT_LOGO, canonicalOrigin).href,
      }} />
      <HomeHero>
        <Image src={settings.hero_image_url ?? DEFAULT_HERO_IMAGE} alt="" fill priority unoptimized sizes="100vw" className={styles.heroPhoto} />
        <div className={`${styles.content} ${styles.heroContent}`}>
          <div className={styles.glass}>
            <div className={styles.heroCopy}>
              {copy.kicker && <p className={styles.kicker}>{copy.kicker}</p>}
              <h1>{copy.heading}{copy.heading_accent && <> <span>{copy.heading_accent}</span></>}</h1>
              {copy.description && <p>{copy.description}</p>}
              <div className={styles.heroActions}>
                <Link className={styles.primary} href={shopHref}>{copy.shop_button}</Link>
                <Link className={styles.outline} href={resellerApplicationHref}>{copy.reseller_button}</Link>
              </div>
              <ul className={styles.assurances}>
                <li><Check aria-hidden="true" size={18} /> {sv ? "Kortbetalning via Stripe" : "Card payments with Stripe"}</li>
                <li><Check aria-hidden="true" size={18} /> {sv
                  ? `Leverans ${standardShipping.estimatedDays.min}–${standardShipping.estimatedDays.max} arbetsdagar`
                  : `Delivery in ${standardShipping.estimatedDays.min}–${standardShipping.estimatedDays.max} business days`}</li>
              </ul>
            </div>
          </div>
          {featured.length > 0 && <ProductFan key={featured.map(({ id }) => id).join(",")} products={featured} lang={lang} />}
        </div>
      </HomeHero>

      <HomeTips>
        <div className={`${styles.content} ${styles.tips}`}>
          <h2>{sv ? "Tips för användning" : "What you can remove"}</h2>
          <ul>
            {tips.map(({ icon: Icon, ...label }) => (
              <li key={label.en}><span><Icon size={18} aria-hidden="true" /></span>{label[lang]}</li>
            ))}
          </ul>
        </div>
      </HomeTips>

      <section id="anvandning" className={`${styles.content} ${styles.uses}`}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>{sv ? "Var skrapar du idag?" : "Where will you scrape today?"}</h2>
            <p>{sv ? "Hitta rätt blad för ytan du arbetar med." : "Find the right blade for the surface you’re working on."}</p>
          </div>
          <Link href={localizedPath(lang, "/use-cases")}>{sv ? "Se alla användningsområden" : "See all uses"}</Link>
        </div>
        <div className={styles.useGrid}>
          <article>
            <h3>{sv ? "Bil & båt" : "Cars & boats"}</h3>
            <p>{sv ? "Insekter, kåda och dekaler." : "Insects, tree sap and decals."}</p>
          </article>
          <article>
            <h3>{sv ? "Fönster & glas" : "Windows & glass"}</h3>
            <p>{sv ? "Färg, etiketter och kitt efter renoveringen." : "Paint, labels and putty after renovation."}</p>
          </article>
          <article>
            <h3>{sv ? "Kök & hushåll" : "Kitchen & home"}</h3>
            <p>{sv ? "Fastbränt, intorkat och tvålavlagringar på kakel." : "Burnt-on food, dried residue and soap deposits on tiles."}</p>
          </article>
          <article>
            <h3>{sv ? "Industri & elektronik" : "Industry & electronics"}</h3>
            <p>{sv ? "Plastblad för ytor där metallverktyg inte får användas." : "Plastic blades for surfaces where metal tools are unsuitable."}</p>
          </article>
        </div>
      </section>

      <section id="produkter" className={`${styles.content} ${styles.products}`}>
        <div className={styles.sectionHeading}>
          <h2>{sv ? "Handla ScrapeRite" : "Shop ScrapeRite"}</h2>
          <Link href={localizedPath(lang, "/collections")}>{sv ? "Se hela sortimentet" : "See all products"}</Link>
        </div>
        {products.length ? <HomeProductGrid products={products} lang={lang} /> :
          <p>{sv ? "Sortimentet visas här när produkter finns tillgängliga." : "Available products will appear here."}</p>}
      </section>

      <section id="om" className={styles.why}>
        <div className={styles.content}>
          <h2>{sv ? "Varför ett blad av " : "Why use a "}<span>{sv ? "plast?" : "plastic blade?"}</span></h2>
          <div>
            <article>
              <h3>{sv ? "Skonsamt mot ytan" : "Gentler on surfaces"}</h3>
              <p>{sv ? "Rätt plastblad kan hjälpa dig att rengöra glas och lack med mindre risk för repor." : "The right plastic blade can help you clean glass and paint with a lower risk of scratching."}</p>
            </article>
            <article>
              <h3>{sv ? "Lyfter upp smutsen" : "Lifts off residue"}</h3>
              <p>{sv ? "Eggen lyfter upp det som sitter fast. Torka av bladet och fortsätt." : "The edge lifts off what’s stuck. Wipe the blade clean and keep going."}</p>
            </article>
            <article>
              <h3>{sv ? "Flera hårdheter" : "Different blade hardnesses"}</h3>
              <p>{sv ? "Välj blad efter ytan och vad som behöver tas bort." : "Choose the blade for the surface and the material you need to remove."}</p>
            </article>
          </div>
          <Link href={localizedPath(lang, "/blade-guide")}>{sv ? "Öppna bladguiden" : "Open the blade guide"}</Link>
        </div>
      </section>

      <section className={`${styles.content} ${styles.reseller}`}>
        <div className={styles.resellerPanel}>
          <div>
            <h2>{sv ? "Sälj ScrapeRite i din butik." : "Sell ScrapeRite in your store."}</h2>
            <p>{sv ? "Ansök om återförsäljarkonto med dina företagsuppgifter." :
              "Apply for a reseller account using your company details."}</p>
          </div>
          <Link href={resellerApplicationHref}>{sv ? "Ansök om återförsäljarkonto" : "Apply for a reseller account"}</Link>
        </div>
      </section>
    </div>
  );
}
