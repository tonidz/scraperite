import { cache } from "react";
import type { ValidLocale } from "@/i18n/config";
import type { CatalogProduct } from "@/lib/catalog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const DEFAULT_HERO_IMAGE = "/scraperite-hero.webp";
export const DEFAULT_LOGO = "/scraperite-logo.svg";
export const DEFAULT_DARK_LOGO = "/scraperite-logo-dark.svg";

export type SiteSettings = {
  logo_url: string | null;
  logo_dark_url: string | null;
  hero_image_url: string | null;
  christmas_lights_enabled: boolean;
  featured_count: number;
  featured_product_ids: string[];
};

export const homeCopyLimits = {
  kicker: 80, heading: 100, heading_accent: 60, description: 350, shop_button: 40, reseller_button: 40,
};

type HomeCopy = Record<keyof typeof homeCopyLimits, string>;

const defaultHomeCopy: Record<ValidLocale, HomeCopy> = {
  sv: {
    kicker: "Plastblad för känsliga ytor",
    heading: "Det lilla verktyget som",
    heading_accent: "borde finnas i varje låda.",
    description: "Etiketter, kåda, insekter och färgstänk fastnar överallt. Välj ett plastblad som passar för glas, lack och andra ytor hemma, i bilen, på båten eller i jobbet.",
    shop_button: "Handla nu",
    reseller_button: "Bli återförsäljare",
  },
  en: {
    kicker: "Plastic blades for delicate surfaces",
    heading: "The little tool that",
    heading_accent: "belongs in every toolbox.",
    description: "Stickers, tree sap, insects and paint splashes cling to surfaces. Choose a plastic blade for glass, paint and other surfaces at home, in your car, on your boat or at work.",
    shop_button: "Shop now",
    reseller_button: "Become a reseller",
  },
};

export const seoLimits = { title: 150, description: 320, og_title: 150, og_description: 320 };

type PageSeo = Record<keyof typeof seoLimits, string | null> & { og_image_url: string | null };

export const readSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data, error } = await getSupabaseAdmin().from("storefront_site_settings")
    .select().eq("id", true).single();
  if (error || !data) throw new Error("Could not read the storefront settings");
  const { logo_url, logo_dark_url, hero_image_url, featured_count, featured_product_ids } = data;
  return { logo_url, logo_dark_url, hero_image_url, featured_count, featured_product_ids,
    christmas_lights_enabled: data.christmas_lights_enabled === true };
});

export const readHomeCopy = cache(async (lang: ValidLocale): Promise<HomeCopy> => {
  const { data, error } = await getSupabaseAdmin().from("storefront_home_copy")
    .select("kicker,heading,heading_accent,description,shop_button,reseller_button").eq("lang", lang).maybeSingle();
  if (error) throw new Error("Could not read the home page copy");
  return data ? data as HomeCopy : defaultHomeCopy[lang];
});

export const readPageSeo = cache(async (lang: ValidLocale, path: string): Promise<PageSeo | null> => {
  const { data, error } = await getSupabaseAdmin().from("storefront_page_seo")
    .select("title,description,og_title,og_description,og_image_url").eq("lang", lang).eq("path", path).maybeSingle();
  if (error) throw new Error("Could not read page SEO");
  return data as PageSeo | null;
});

export function selectFeaturedProducts(products: CatalogProduct[], settings: SiteSettings) {
  const slots = settings.featured_product_ids.slice(0, settings.featured_count);
  const selectedIds = new Set(slots);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const remaining = products.filter((product) => !selectedIds.has(product.id));
  const bigGripper = remaining.findIndex((product) => /^big gripper\b/i.test(product.name));
  if (bigGripper > 0) remaining.unshift(...remaining.splice(bigGripper, 1));
  let nextProduct = 0;
  return Array.from({ length: settings.featured_count }, (_, index) => productsById.get(slots[index]) ?? remaining[nextProduct++])
    .filter((product): product is CatalogProduct => Boolean(product));
}
