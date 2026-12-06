import { localizedPath } from "@/i18n/paths";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { localeNames, locales, type ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { retailProducts } from "@/lib/catalog";
import {
  DEFAULT_DARK_LOGO, DEFAULT_HERO_IMAGE, DEFAULT_LOGO, homeCopyLimits,
  readHomeCopy, readPageSeo, readSiteSettings, seoLimits,
} from "@/lib/site-settings";
import { getStaticSeoDefaults, isStaticSeoPath, productSeoDefaults, publicPageUrl, staticSeoPages } from "@/lib/storefront-seo";
import { getProducts } from "@/lib/stripe/products";
import { saveFeaturedProducts, saveHomeCopy, savePageSeo, saveSiteAsset, setChristmasLights } from "./actions";
import { FeaturedProductsFields } from "./featured-products-fields";

const control = "mt-1 block w-full rounded-lg border border-[#D5C9BE] bg-white px-3 py-2";
const button = "w-fit rounded-full brand-button px-4 py-2 font-semibold";
const panel = "space-y-4 rounded-2xl border border-[#ECE4DB] bg-white p-5 sm:p-6";

const messages: Record<string, string> = {
  saved: "Ändringarna är sparade.",
  input: "Kontrollera textfälten och försök igen.",
  products: "Välj aktiva produkter med ett butikspris. Varje produkt kan visas på ett kort.",
  image: "Välj en PNG-, JPG- eller WebP-bild som är högst 2 MB.",
  image_url: "Ange en HTTPS-adress eller en sökväg till en bild på webbplatsen.",
  error: "Ändringen kunde inte sparas. Försök igen.",
};

function LanguageSelect({ language }: { language: ValidLocale }) {
  return <label>Språk<select name="language" defaultValue={language} className={control}>
    {locales.map((locale) => <option key={locale} value={locale}>{localeNames[locale]}</option>)}
  </select></label>;
}

function ImageFields({ url, name = "image_url" }: { url: string | null; name?: string }) {
  return (
    <div className="space-y-3">
      <label className="block">Ladda upp bild <span className="text-sm text-[#5E554D]">(PNG, JPG eller WebP, max 2 MB)</span>
        <input type="file" accept="image/png,image/jpeg,image/webp" name="image_file" className={control} />
      </label>
      <label className="block">Bildadress<input name={name} defaultValue={url ?? ""} maxLength={2048} className={control}
        placeholder="https://…" /></label>
      <p className="text-sm text-[#5E554D]">Töm bildadressen för att använda standardbilden igen.</p>
    </div>
  );
}

function SiteAssetEditor({ title, url, current, action, language, dark = false, wide = false }: {
  title: string; url: string | null; current: string; action: (form: FormData) => Promise<void>;
  language?: ValidLocale; dark?: boolean; wide?: boolean;
}) {
  return <section className={panel}>
    <h2 className="text-xl font-bold">{title}</h2>
    <div className={`relative overflow-hidden rounded-xl border border-[#ECE4DB] ${wide ? "aspect-[3/1]" : "h-28"} ${dark ? "bg-[#1F1B17]" : "bg-[#FBF8F4]"}`}>
      <Image src={current} alt={title} fill unoptimized sizes="(max-width: 640px) 100vw, 600px"
        className={wide ? "object-cover" : "object-contain p-4"} />
    </div>
    <form action={action} className="space-y-3">
      {language && <input type="hidden" name="language" value={language} />}
      <ImageFields url={url} />
      <button className={button}>Spara bild</button>
    </form>
  </section>;
}

export default async function SettingsPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ tab?: string; language?: string; page?: string; state?: string }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const tab = searchParams.tab === "home" || searchParams.tab === "seo" ? searchParams.tab : "brand";
  const language = searchParams.language === "en" || searchParams.language === "sv" ? searchParams.language : lang;
  const path = localizedPath(lang, "/admin/settings");
  const [settings, catalog, copy] = await Promise.all([
    readSiteSettings(), tab === "brand" ? [] : getProducts(), tab === "home" ? readHomeCopy(language) : null,
  ]);
  const products = catalog.slice().sort((a, b) => a.name.localeCompare(b.name, "sv"));
  const seoProduct = products.find((product) => `/products/${product.id}` === searchParams.page);
  const seoPath = searchParams.page && isStaticSeoPath(searchParams.page) ? searchParams.page : "/";
  const page = seoProduct ? `/products/${seoProduct.id}` : seoPath;
  const seo = tab === "seo" ? await readPageSeo(language, page) : null;
  const defaults = seoProduct ? productSeoDefaults(language, seoProduct) : getStaticSeoDefaults(language, seoPath);
  const tabs = [["brand", "Logotyp"], ["home", "Startsida"], ["seo", "SEO"]];

  return (
    <section className="min-h-screen bg-[#FBF8F4] px-5 py-10 text-[#1F1B17]">
      <div className="mx-auto max-w-[1096px] space-y-6">
        <h1 className="text-4xl font-extrabold">Inställningar</h1>
        <nav className="flex flex-wrap gap-2" aria-label="Inställningar">
          {tabs.map(([id, label]) => <Link key={id} href={`${path}?tab=${id}&language=${language}`}
            aria-current={tab === id ? "page" : undefined}
            className={tab === id ? "rounded-full bg-[#1F1B17] px-4 py-2 font-semibold text-white" : "rounded-full border bg-white px-4 py-2"}>{label}</Link>)}
        </nav>
        {searchParams.state && messages[searchParams.state] && <p role="status" className="rounded-xl bg-[#FDEBDD] p-4">
          {messages[searchParams.state]}
        </p>}

        {tab === "brand" && <div className="grid gap-4 md:grid-cols-2">
          <SiteAssetEditor title="Logotyp på ljus bakgrund" url={settings.logo_url}
            current={settings.logo_url ?? DEFAULT_LOGO} action={saveSiteAsset.bind(null, lang, "logo_url")} />
          <SiteAssetEditor title="Logotyp på mörk bakgrund" url={settings.logo_dark_url}
            current={settings.logo_dark_url ?? settings.logo_url ?? DEFAULT_DARK_LOGO} dark={Boolean(settings.logo_dark_url || !settings.logo_url)}
            action={saveSiteAsset.bind(null, lang, "logo_dark_url")} />
        </div>}

        {tab === "home" && copy && <>
          <section aria-labelledby="christmas-lights-heading" className={panel}>
            <form action={setChristmasLights.bind(null, lang, language, !settings.christmas_lights_enabled)}
              className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="christmas-lights-heading" className="text-xl font-bold">Jullampor i hero</h2>
              <button type="submit" role="switch" aria-checked={settings.christmas_lights_enabled}
                className="inline-flex min-h-11 items-center gap-3 rounded-full border border-[#E2D9CF] bg-white px-4 py-2 font-semibold">
                <span>Aktivera jul</span>
                <span aria-hidden="true" className={settings.christmas_lights_enabled
                  ? "rounded-full bg-[#1F1B17] px-3 py-1 text-sm text-white"
                  : "rounded-full bg-[#F6F3EF] px-3 py-1 text-sm text-[#5E554D]"}>
                  {settings.christmas_lights_enabled ? "På" : "Av"}
                </span>
              </button>
            </form>
          </section>

          <SiteAssetEditor title="Bakgrundsbild i hero" url={settings.hero_image_url} wide
            current={settings.hero_image_url ?? DEFAULT_HERO_IMAGE} language={language}
            action={saveSiteAsset.bind(null, lang, "hero_image_url")} />

          <section className={panel}>
            <h2 className="text-xl font-bold">Text i hero</h2>
            <form action={path} method="get" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="tab" value="home" />
              <LanguageSelect language={language} />
              <button className="rounded-full border px-4 py-2">Byt språk</button>
            </form>
            <form key={language} action={saveHomeCopy.bind(null, lang, language)} className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">Text över rubriken<input name="kicker" defaultValue={copy.kicker} maxLength={homeCopyLimits.kicker} className={control} /></label>
              <label>Huvudrubrik<input name="heading" defaultValue={copy.heading} maxLength={homeCopyLimits.heading} className={control} required /></label>
              <label>Färgmarkerad fortsättning<input name="heading_accent" defaultValue={copy.heading_accent} maxLength={homeCopyLimits.heading_accent} className={control} /></label>
              <label className="sm:col-span-2">Brödtext<textarea name="description" defaultValue={copy.description} maxLength={homeCopyLimits.description} rows={3} className={control} /></label>
              <label>Köpknapp<input name="shop_button" defaultValue={copy.shop_button} maxLength={homeCopyLimits.shop_button} className={control} required /></label>
              <label>Återförsäljarknapp<input name="reseller_button" defaultValue={copy.reseller_button} maxLength={homeCopyLimits.reseller_button} className={control} required /></label>
              <button className={button}>Spara text</button>
            </form>
          </section>

          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Produkter i kortleken</h2>
              <a href={localizedPath(language)} target="_blank" rel="noopener" className="text-sm font-semibold underline">
                Visa startsidan i ny flik
              </a>
            </div>
            <p className="text-sm text-[#5E554D]">
              Tomma platser fylls automatiskt. På mobilen visas bara det första kortet. Välj noll för att dölja alla kort.
            </p>
            <form key={JSON.stringify([settings.featured_count, settings.featured_product_ids])}
              action={saveFeaturedProducts.bind(null, lang)} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="language" value={language} />
              <FeaturedProductsFields count={settings.featured_count} slots={settings.featured_product_ids}
                products={retailProducts(products).map(({ id, name }) => ({ id, name }))} controlClassName={control} />
              <button className={button}>Spara kortlek</button>
            </form>
          </section>
        </>}

        {tab === "seo" && <section className={panel}>
          <h2 className="text-xl font-bold">Sökresultat och delning</h2>
          <form action={path} method="get" className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value="seo" />
            <LanguageSelect language={language} />
            <label>Sida<select name="page" defaultValue={page} className={control}>
              <optgroup label="Informationssidor">
                {Object.entries(staticSeoPages).map(([url, translations]) => <option key={url} value={url}>{url === "/" ? "Startsidan" : translations.sv[0].replace(/ \| ScrapeRite$/, "")}</option>)}
              </optgroup>
              {products.length > 0 && <optgroup label="Produkter">
                {products.map((product) => <option key={product.id} value={`/products/${product.id}`}>{product.name}</option>)}
              </optgroup>}
            </select></label>
            <button className="rounded-full border px-4 py-2">Visa sida</button>
          </form>
          <p className="break-all text-sm text-[#5E554D]">{publicPageUrl(language, page)}</p>
          <p className="text-sm text-[#5E554D]">Tomma fält använder sidans standardvärden.</p>
          <form key={`${language}:${page}`} action={savePageSeo.bind(null, lang, language, page)} className="space-y-3">
            <label className="block">Metarubrik<input name="title" defaultValue={seo?.title ?? ""} placeholder={defaults.title}
              maxLength={seoLimits.title} className={control} /></label>
            <label className="block">Metabeskrivning<textarea name="description" defaultValue={seo?.description ?? ""} placeholder={defaults.description}
              maxLength={seoLimits.description} className={control} rows={3} /></label>
            <div className="space-y-3 border-t border-[#ECE4DB] pt-4">
              <h3 className="font-bold">Open Graph</h3>
              <label className="block">Rubrik vid delning<input name="og_title" defaultValue={seo?.og_title ?? ""}
                placeholder={seo?.title ?? defaults.title} maxLength={seoLimits.og_title} className={control} /></label>
              <label className="block">Beskrivning vid delning<textarea name="og_description" defaultValue={seo?.og_description ?? ""}
                placeholder={seo?.description ?? defaults.description} maxLength={seoLimits.og_description} rows={3} className={control} /></label>
              <ImageFields key={seo?.og_image_url ?? "default"} name="og_image_url" url={seo?.og_image_url ?? null} />
            </div>
            <button className={button}>Spara SEO</button>
          </form>
        </section>}
      </div>
    </section>
  );
}
