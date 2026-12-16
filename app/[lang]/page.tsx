import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ChristmasLights } from "@/components/home/christmas-lights";
import { HomeHero, HomeTips } from "@/components/home/home-motion";
import { HomeProductGrid, MobileFeaturedProduct, ProductFan } from "@/components/home/home-products";
import styles from "@/components/home/home.module.css";
import { locales, type ValidLocale } from "@/i18n/config";
import { bricolage } from "@/lib/fonts";
import { SHIPPING_OPTIONS } from "@/lib/stripe/config";
import { retailProducts } from "@/lib/catalog";
import { DEFAULT_HERO_IMAGE, DEFAULT_LOGO, readHomeCopy, readSiteSettings, selectFeaturedProducts } from "@/lib/site-settings";
import { canonicalOrigin, publicPageUrl, staticPageMetadata, storefrontSiteName } from "@/lib/storefront-seo";
import { getProducts } from "@/lib/stripe/products";
import { StructuredData } from "@/components/structured-data";

export const generateMetadata = staticPageMetadata("/");

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const tips = [
  { path: "M4 4h12l4 4v12H4z M16 4v4h4", sv: "Klistermärken", en: "Stickers" },
  { path: "M12 3c3 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.5 6-11z", sv: "Kåda", en: "Tree sap" },
  { path: "M9 7a3 3 0 016 0 M8 9h8v6a4 4 0 01-8 0z M12 9v10 M4 12h4 M16 12h4 M5 18l3-2 M19 18l-3-2 M6 6l2 2 M18 6l-2 2", sv: "Insekter", en: "Insects" },
  { path: "M18 3l3 3-9 9-3-3z M9 12l-3 3c-1.5 1.5-1 4-3 5 3 1 6 .5 7-2l2-3", sv: "Färgstänk", en: "Paint splashes" },
  { path: "M12 3c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2.5 1.5-4 2.5-5 .5 2 1.5 3 2.5 3 0-3-1-5 0-8z", sv: "Fastbränt", en: "Burnt-on residue" },
];

const uses = [
  { topic: "bil", image: "/scraperite-hero.webp", sv: ["Bil & båt", "Insekter, kåda och dekaler."], en: ["Cars & boats", "Insects, tree sap and decals."] },
  { topic: "hem", image: "/sticker-removal.png", sv: ["Fönster & glas", "Färg, etiketter och kitt efter renoveringen."], en: ["Windows & glass", "Paint, labels and putty after renovation."] },
  { topic: "hem", image: "/Pan_cleaning_home_page.jpg", sv: ["Kök & hushåll", "Fastbränt, intorkat och tvålavlagringar på kakel."], en: ["Kitchen & home", "Burnt-on food, dried residue and soap deposits on tiles."] },
  { topic: "industri", image: "/letter_removal.webp", sv: ["Industri & elektronik", "Plastblad för ytor där metallverktyg inte får användas."], en: ["Industry & electronics", "Plastic blades for surfaces where metal tools are unsuitable."] },
] as const;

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
      {sv && <StructuredData data={{
        "@context": "https://schema.org", "@type": "WebSite", "@id": `${canonicalOrigin().origin}/#website`,
        name: storefrontSiteName, alternateName: ["Skrapa rätt", "ScrapeRite Sverige", "ScrapeRite"],
        url: publicPageUrl(lang, "/"),
        publisher: { "@id": `${canonicalOrigin().origin}/#organization` },
      }} />}
      <StructuredData data={{
        "@context": "https://schema.org", "@type": "Organization", "@id": `${canonicalOrigin().origin}/#organization`,
        name: "ScrapeRite", legalName: "Verras AB", url: publicPageUrl("sv", "/"),
        logo: new URL(settings.logo_url ?? DEFAULT_LOGO, canonicalOrigin()).href,
      }} />
      <HomeHero>
        <div className={styles.heroBackdrop}>
          <Image src={settings.hero_image_url ?? DEFAULT_HERO_IMAGE} alt="" fill priority unoptimized sizes="100vw" className={styles.heroPhoto} />
        </div>
        {settings.christmas_lights_enabled && <ChristmasLights />}
        <div className={`${styles.content} ${styles.heroContent}`}>
          <div className={styles.glass}>
            <div className={styles.heroCopy}>
              {copy.kicker && <p className={styles.kicker}>{copy.kicker}</p>}
              <h1>{copy.heading}{copy.heading_accent && <> <span>{copy.heading_accent}</span></>}</h1>
              {copy.description && <p>{copy.description}</p>}
              <div className={styles.heroActions}>
                <Link className={`${styles.primary} ${styles.desktopOnly}`} href={shopHref}>{copy.shop_button}</Link>
                <Link className={`${styles.primary} ${styles.mobileOnly}`} href={localizedPath(lang, "/collections")}>{copy.shop_button}</Link>
                <Link className={`${styles.outline} ${styles.desktopOnly}`} href={resellerApplicationHref}>{copy.reseller_button}</Link>
                <Link className={`${styles.outline} ${styles.mobileOnly}`} href={localizedPath(lang, "/resellers")}>{copy.reseller_button}</Link>
              </div>
              <ul className={styles.assurances}>
                <li><Check aria-hidden="true" size={18} /> {sv ? "Kortbetalning via Stripe" : "Card payments with Stripe"}</li>
                <li><Check aria-hidden="true" size={18} /> {sv
                  ? `Leverans ${standardShipping.estimatedDays.min}–${standardShipping.estimatedDays.max} arbetsdagar`
                  : `Delivery in ${standardShipping.estimatedDays.min}–${standardShipping.estimatedDays.max} business days`}</li>
              </ul>
            </div>
          </div>
          {featured.length > 0 && <>
            <ProductFan key={featured.map(({ id }) => id).join(",")} products={featured} lang={lang} />
            <MobileFeaturedProduct product={featured[0]} lang={lang} />
          </>}
        </div>
      </HomeHero>

      <HomeTips>
        <div className={`${styles.content} ${styles.tips}`}>
          <h2>
            {sv ? "Tips för användning" : "What you can remove"}
            <svg className={styles.desktopOnly} width="34" height="18" viewBox="0 0 34 18" fill="none" stroke="currentColor"
              strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12c8-8 18-9 28-4M24 3l6 5-7 3" />
            </svg>
            <span className={styles.mobileOnly} aria-hidden="true">↘</span>
          </h2>
          <ul role="list">
            {tips.map(({ path, ...label }) => (
              <li key={label.en}>
                <span aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
                </span>
                {label[lang]}
              </li>
            ))}
          </ul>
        </div>
      </HomeTips>

      <section id="anvandning" className={`${styles.content} ${styles.uses}`}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>{sv ? "Skrapa rätt på olika ytor" : "Where will you scrape today?"}</h2>
            <p>{sv ? "Välj rätt plastskrapa och blad för glas, billack eller andra känsliga ytor." : "Find the right blade for the surface you’re working on."}</p>
          </div>
          <Link className={styles.desktopOnly} href={localizedPath(lang, "/use-cases")}>{sv ? "Se alla användningsområden" : "See all uses"}</Link>
        </div>
        <div className={styles.useGrid}>
          {uses.map(use => (
            <article key={use.image}>
              <Link className={styles.useImage} href={localizedPath(lang, `/use-cases?topic=${use.topic}#omraden`)} aria-label={use[lang][0]}>
                <span><Image src={use.image} alt="" fill sizes="(max-width: 720px) 50vw, 1px" /></span>
                <strong>{use[lang][0]}</strong>
              </Link>
              <h3 className={styles.desktopOnly}>{use[lang][0]}</h3>
              <p>{use[lang][1]}</p>
            </article>
          ))}
        </div>
        <Link className={`${styles.mobileOnly} ${styles.mobileSectionLink}`} href={localizedPath(lang, "/use-cases")}>
          {sv ? "Alla användningsområden" : "See all uses"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <section id="produkter" className={`${styles.content} ${styles.products}`}>
        <div className={styles.sectionHeading}>
          <h2>{sv ? "Handla ScrapeRite" : "Shop ScrapeRite"}</h2>
          <Link href={localizedPath(lang, "/collections")}>
            <span className={styles.desktopOnly}>{sv ? "Se hela sortimentet" : "See all products"}</span>
            <span className={styles.mobileOnly}>{sv ? "Alla" : "View all"} <ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        </div>
        {products.length ? <HomeProductGrid products={products} lang={lang} mobileCarousel /> :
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
            <p className={styles.resellerKicker}>{sv ? "För återförsäljare" : "For resellers"}</p>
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
