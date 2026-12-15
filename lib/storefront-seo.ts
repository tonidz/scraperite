import { localizedPath } from "@/i18n/paths";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { defaultLocale, locales, type ValidLocale } from "@/i18n/config";
import { siteOrigin } from "@/lib/site-url";
import { DEFAULT_HERO_IMAGE, readPageSeo, readSiteSettings } from "@/lib/site-settings";

export function canonicalOrigin() {
  return siteOrigin();
}
export const storefrontSiteName = "Skraparätt";

type SeoDefaults = { title: string; description: string; image?: string };

export const staticSeoPages = {
  "/": {
    sv: ["Skrapa rätt med ScrapeRite | Plastskrapor och plastblad", "Hos Skraparätt hittar du plastskrapor och dubbelsidiga plastblad från ScrapeRite. Välj rätt blad för att skrapa på glas, billack och andra känsliga ytor."],
    en: ["ScrapeRite Sweden | Plastic scrapers and blades", "Shop ScrapeRite plastic scrapers and double-edged plastic blades for glass, paint and other surfaces at home, in your car, on your boat or at work."],
  },
  "/collections": {
    sv: ["Plastskrapor och plastblad | Skraparätt – ScrapeRite", "Jämför ScrapeRites plastskrapor och plastblad för glas, lack och andra ytor. Se priser och välj skrapa och blad för jobbet."],
    en: ["Plastic scraper and blade shop | ScrapeRite", "Compare ScrapeRite scrapers and plastic blades by price, pack size and the surfaces you work on."],
  },
  "/blade-guide": {
    sv: ["Bladguide för plastskrapor | Skraparätt – ScrapeRite", "Jämför färg, hårdhet och egenskaper hos ScrapeRites plastblad och välj rätt blad för ytan du ska skrapa."],
    en: ["Plastic blade guide | ScrapeRite", "Compare ScrapeRite blade colours, hardness and properties to choose a blade for your surface."],
  },
  "/use-cases": {
    sv: ["Skrapa rätt på glas, lack och andra ytor | Skraparätt", "Lär dig hur du använder en plastskrapa för att ta bort klistermärken, kåda och färgstänk på olika ytor hemma, på bilen och på båten."],
    en: ["Uses for plastic scrapers | ScrapeRite", "Find tips for lifting labels, sap, paint splashes and other residue at home, in your car, on your boat and at work."],
  },
  "/demo": {
    sv: ["Så använder du en plastskrapa | ScrapeRite", "Se ScrapeRites demonstrationer och få tips om hur du skrapar med plastblad på olika ytor."],
    en: ["How to use a plastic scraper | ScrapeRite", "Watch ScrapeRite demonstrations and learn how to use plastic scraper blades on different surfaces."],
  },
  "/resellers": {
    sv: ["Bli återförsäljare | ScrapeRite", "Ansök om att sälja ScrapeRites plastskrapor och plastblad. Godkända återförsäljare får tillgång till företagskatalogen."],
    en: ["Become a reseller | ScrapeRite", "Apply to sell ScrapeRite plastic scrapers and blades. Approved resellers get access to the trade catalogue."],
  },
  "/company-details": {
    sv: ["Företagsuppgifter | ScrapeRite", "Kontaktuppgifter och företagsinformation för Verras AB, som driver ScrapeRite i Sverige."],
    en: ["Company details | ScrapeRite", "Contact and company details for Verras AB, the company behind ScrapeRite in Sweden."],
  },
  "/purchase-terms": {
    sv: ["Köpvillkor | ScrapeRite", "Läs ScrapeRites villkor för beställning, betalning, leverans och ångerrätt."],
    en: ["Terms of sale | ScrapeRite", "Read ScrapeRite’s terms for ordering, payment, delivery and withdrawal."],
  },
  "/use-terms": {
    sv: ["Användarvillkor | ScrapeRite", "Läs villkoren för hur du får använda ScrapeRites webbplats och återförsäljarportal."],
    en: ["Terms of use | ScrapeRite", "Read the terms for using the ScrapeRite website and reseller portal."],
  },
  "/privacy-policy": {
    sv: ["Integritetspolicy | ScrapeRite", "Se hur ScrapeRite behandlar personuppgifter och hur du utövar dina rättigheter."],
    en: ["Privacy policy | ScrapeRite", "See how ScrapeRite handles personal data and how to exercise your rights."],
  },
  "/cookie-policy": {
    sv: ["Cookiepolicy | ScrapeRite", "Läs hur ScrapeRite använder cookies och hur du ändrar dina val."],
    en: ["Cookie policy | ScrapeRite", "Find out how ScrapeRite uses cookies and how to change your choices."],
  },
  "/returns": {
    sv: ["Retur och ångerrätt | ScrapeRite", "Så ångrar du ett köp eller skickar tillbaka en vara till ScrapeRite."],
    en: ["Returns and withdrawal | ScrapeRite", "Find out how to withdraw from a purchase or return an item to ScrapeRite."],
  },
  "/complaints": {
    sv: ["Reklamation | ScrapeRite", "Så kontaktar du ScrapeRite om en vara är felaktig eller skadad."],
    en: ["Complaints | ScrapeRite", "Find out how to contact ScrapeRite about a faulty or damaged item."],
  },
  "/disputes": {
    sv: ["Tvistlösning och ARN | ScrapeRite", "Här finns information om hur du kan gå vidare med en olöst tvist som konsument."],
    en: ["Dispute resolution | ScrapeRite", "Find out where to turn if a consumer dispute remains unresolved."],
  },
} as const;

type StaticSeoPath = keyof typeof staticSeoPages;

export function isStaticSeoPath(path: string): path is StaticSeoPath {
  return Object.prototype.hasOwnProperty.call(staticSeoPages, path);
}

export function getStaticSeoDefaults(lang: ValidLocale, path: StaticSeoPath): SeoDefaults {
  const [title, description] = staticSeoPages[path][lang];
  return { title, description };
}

export function productSeoDefaults(lang: ValidLocale, product: { name: string; description: string | null; images: string[] }): SeoDefaults {
  return {
    title: `${product.name} | ScrapeRite`,
    description: product.description?.trim().slice(0, 320) || (lang === "sv"
      ? `Se pris, förpackning och produktinformation för ${product.name} hos ScrapeRite.`
      : `See pricing, pack size and product information for ${product.name} at ScrapeRite.`),
    image: product.images[0],
  };
}

export function publicPageUrl(lang: ValidLocale, path: string) {
  return new URL(localizedPath(lang, path), canonicalOrigin()).href;
}

export async function isIndexableHost() {
  if (process.env.NODE_ENV !== "production") return false;
  const headerStore = await headers();
  const host = (headerStore.get("x-forwarded-host") ?? headerStore.get("host"))
    ?.split(",")[0]?.trim().split(":")[0]?.toLowerCase();
  return host === canonicalOrigin().host;
}

export async function storefrontMetadata(lang: ValidLocale, path: string, defaults: SeoDefaults): Promise<Metadata> {
  const [custom, settings] = await Promise.all([readPageSeo(lang, path), readSiteSettings()]);
  const title = custom?.title || defaults.title;
  const description = custom?.description || defaults.description;
  const ogTitle = custom?.og_title || title;
  const ogDescription = custom?.og_description || description;
  const image = new URL(custom?.og_image_url || defaults.image || settings.hero_image_url || DEFAULT_HERO_IMAGE, canonicalOrigin()).href;
  const url = publicPageUrl(lang, path);
  const index = await isIndexableHost();

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: { ...Object.fromEntries(locales.map((locale) => [locale, publicPageUrl(locale, path)])), "x-default": publicPageUrl(defaultLocale, path) },
    },
    openGraph: {
      type: "website",
      siteName: storefrontSiteName,
      title: ogTitle,
      description: ogDescription,
      url,
      locale: lang === "sv" ? "sv_SE" : "en_GB",
      alternateLocale: lang === "sv" ? "en_GB" : "sv_SE",
      images: [{ url: image, alt: defaults.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [image],
    },
    robots: { index, follow: index },
  };
}

export function staticPageMetadata(path: StaticSeoPath) {
  return async ({ params }: { params: Promise<{ lang: ValidLocale }> }) => {
    const { lang } = await params;
    return locales.includes(lang) ? storefrontMetadata(lang, path, getStaticSeoDefaults(lang, path)) : {};
  };
}
