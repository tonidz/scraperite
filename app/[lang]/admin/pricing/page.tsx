import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ImageIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { packageMeasurementFields, readProductPackageMeasurements } from "@/lib/product-package-measurements";
import { listProductBrands } from "@/lib/product-brands";
import { getStaffUser } from "@/lib/resellers";
import { availableStock, listShopProducts, type ShopProduct } from "@/lib/shop-catalog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { saveProduct, saveProductBrandSelection, saveStock } from "./actions";
import { PricingPanel } from "./pricing-panel";
import { ProductChapterEditor } from "./product-chapter-editor";
import { button, control, muted, neutralButton, panel, productSku } from "./product-controls";

const tabs = [
  ["priser", "Priser & rabatter"],
  ["produkt", "Produktinfo"],
  ["innehall", "Innehåll på produktsidan"],
  ["lager", "Lager"],
] as const;

const badge = "rounded-full px-3 py-1 text-xs font-bold";

const messages: Record<string, string> = {
  saved: "Ändringarna är sparade.",
  brand_saved: "Produktens varumärke är sparat.",
  brand: "Välj ett varumärke i listan.",
  chapter_input: "Välj ett giltigt produktavsnitt.",
  input: "Kontrollera uppgifterna. En generell mängdrabatt kräver ett minsta antal på två.",
  reseller_catalog: "Produkten behöver ett aktivt återförsäljarpris för företagets prisnivå.",
  price: "Kampanjpriset måste vara större än noll och lägre än ordinarie pris.",
  sale_reference: "Tidigare lägsta pris måste vara ett giltigt belopp som är högre än kampanjpriset.",
  measurements: "Ange positiva mått i millimeter och vikt i gram, med högst två decimaler.",
  stock_input: "Ange lagersaldot som ett heltal från noll, eller lämna fältet tomt för att stänga av lagerstyrningen.",
  stock_reserved: "Lagersaldot måste täcka det antal som redan är reserverat i kassan.",
  stock_changed: "Lagersaldot har ändrats sedan sidan öppnades. Kontrollera det aktuella saldot och försök igen.",
  image: "Välj en PNG-, JPG- eller WebP-bild på högst 2 MB.",
  image_limit: "En produkt kan ha högst åtta bilder.",
  error: "Ändringen kunde inte sparas. Försök igen.",
};

function Thumbnail({ src, size }: { src?: string; size: number }) {
  return (
    <div className="grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[#ECE4DB] bg-white"
      style={{ width: size, height: size }} aria-hidden="true">
      {src ? <Image src={src} width={size} height={size} alt="" unoptimized className="size-full object-contain p-1" />
        : <ImageIcon size={20} className="text-[#7B7067]" />}
    </div>
  );
}

function ProductForm({ lang, product }: { lang: string; product?: ShopProduct }) {
  const { length, width, height, weight } = readProductPackageMeasurements(product);
  const values = [length, width, height, weight];
  return (
    <form action={saveProduct.bind(null, lang, product?.id ?? "")} className={`${panel} !space-y-0 grid gap-4 sm:grid-cols-2`}>
      <label>Namn<input name="name" className={control} required maxLength={250} defaultValue={product?.name} /></label>
      <label>Artikelnummer<input name="sku" className={control} maxLength={120} defaultValue={productSku(product)} /></label>
      <label>Serie<input name="series" className={control} maxLength={120} defaultValue={product?.metadata.series} /></label>
      {!product && <label>Ordinarie pris (kr)<input name="amount" className={control} required inputMode="decimal" /></label>}
      {product && <label className="self-end py-2"><input name="active" type="checkbox" defaultChecked={product.active} /> Visas i webbshoppen</label>}
      <label className="sm:col-span-2">Beskrivning
        <textarea name="description" rows={3} className={control} maxLength={12000} defaultValue={product?.description ?? ""} />
      </label>
      <fieldset className="min-w-0 space-y-2 sm:col-span-2">
        <legend className="font-semibold">Produktförpackning</legend>
        <p className={muted}>Mät och väg den förpackning kunden köper, inklusive innehållet.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {packageMeasurementFields.map(([key, label], index) => <label key={key}>{label}
            <input name={key} className={control} inputMode="decimal" maxLength={9}
              defaultValue={String(values[index] ?? "").replace(".", ",")} />
          </label>)}
        </div>
      </fieldset>
      <fieldset className="min-w-0 space-y-3 sm:col-span-2">
        <legend className="font-semibold">Bilder</legend>
        {!!product?.images.length && <div className="flex flex-wrap gap-2">
          {product.images.map((image, index) => <Thumbnail key={`${index}:${image}`} src={image} size={80} />)}
        </div>}
        <label className="block text-sm font-semibold">+ Ladda upp
          <input className={control} type="file" name="image_file" accept="image/png,image/jpeg,image/webp" />
          <span className={muted}>PNG, JPG eller WebP, max 2 MB. Bilden läggs till när du sparar.</span>
        </label>
        <details>
          <summary className="cursor-pointer font-semibold">Hantera bildadresser</summary>
          <label className="mt-2 block text-sm">Bildadresser, en per rad
            <textarea name="images" rows={3} className={control} defaultValue={product?.images.join("\n")} />
          </label>
        </details>
      </fieldset>
      <div className="flex justify-end sm:col-span-2">
        <button className={button}>{product ? "Spara produkt" : "Skapa utkast"}</button>
      </div>
    </form>
  );
}

export default async function PricingPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ product?: string; tab?: string; state?: string; rule?: string; contentLang?: string; chapter?: string }>;
}) {
  const { lang } = await routeParams;
  const query = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const client = getSupabaseAdmin();
  const products = (await listShopProducts(true)).slice().sort((a, b) => a.name.localeCompare(b.name, "sv"));
  const creating = query.product === "new" || products.length === 0;
  const selected = creating ? undefined : products.find(({ id }) => id === query.product) ?? products[0];
  const tab = tabs.find(([key]) => key === query.tab)?.[0]
    ?? (query.contentLang || query.chapter ? "innehall" : "priser");
  const contentLang = query.contentLang === "en" ? "en" : "sv";
  const available = selected ? availableStock(selected) : null;
  const brands = tab === "innehall" && selected ? await listProductBrands() : [];
  const pricing = tab === "priser" && selected ? await Promise.all([
    client.from("reseller_applications").select("id,company_name,email").eq("status", "approved").order("company_name"),
    client.from("reseller_discount_rules").select("*").order("min_quantity").order("id"),
    client.from("reseller_catalog_prices").select("*").eq("stripe_product_id", selected.id).order("package_sku").order("price_level"),
  ]) : null;
  if (pricing?.some(({ error }) => error)) throw new Error("Could not load reseller pricing");
  const relevantRules = pricing?.[1].data?.filter((rule) => !rule.stripe_product_id || rule.stripe_product_id === selected?.id);
  const href = (product: string, key = tab) => `?product=${encodeURIComponent(product)}&tab=${key}`;
  const status = !query.chapter && query.state ? messages[query.state] : undefined;

  return (
    <div className="grid min-w-0 items-start gap-5 min-[1260px]:grid-cols-[285px_minmax(0,1fr)]">
      <aside className={`${panel} !p-3 sm:!p-4`} aria-label="Produktlista">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Produkter ({products.length})</h2>
          <Link className="inline-flex min-h-9 items-center rounded-full bg-[#1F1B17] px-3.5 text-sm font-semibold text-white hover:bg-[#39312A]" href={href("new", "produkt")} aria-current={creating ? "page" : undefined}>+ Ny produkt</Link>
        </div>
        <nav className="grid gap-2 min-[600px]:grid-cols-2 min-[1260px]:grid-cols-1" aria-label="Välj produkt">
          {products.map((product) => {
            const stock = availableStock(product);
            return (
              <Link key={product.id} href={href(product.id, creating ? "priser" : tab)} aria-current={selected?.id === product.id ? "page" : undefined}
                className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-transparent px-2 py-2 hover:bg-[#F6F3EF] aria-[current=page]:border-[#F26B1D] aria-[current=page]:bg-[#FDEBDD]">
                <Thumbnail src={product.images[0]} size={48} />
                <span className="min-w-0 flex-1">
                  <strong className="block break-words text-sm">{product.name}</strong>
                  <span className="block break-words text-xs text-[#5E554D]">
                    {[productSku(product), product.active ? null : "Utkast"].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-[#5E554D]">
                  {stock === null ? "Ej lagerstyrd" : <><strong className="block text-sm text-[#1F1B17]">{stock}</strong>kan säljas</>}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <section id="produkt" className="min-w-0 scroll-mt-6 space-y-5" aria-labelledby="product-heading">
        {selected ? <>
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Thumbnail src={selected.images[0]} size={72} />
              <div className="min-w-0 space-y-2">
                <h1 id="product-heading" className="break-words">{selected.name}</h1>
                <div className="flex flex-wrap items-center gap-2">
                  {productSku(selected) && <span className={muted}>{productSku(selected)}</span>}
                  <span className={`${badge} ${selected.active ? "bg-[#E3F0E7] text-[#315D42]" : "bg-[#ECE4DB] text-[#5E554D]"}`}>
                    {selected.active ? "Visas i webbshoppen" : "Utkast"}
                  </span>
                  <span className={`${badge} bg-white text-[#5E554D]`}>
                    {available === null ? "Ej lagerstyrd" : `${available} kan säljas · ${selected.stock_reserved} reserverade`}
                  </span>
                </div>
              </div>
            </div>
            {selected.active && <Link className={neutralButton} href={localizedPath(lang, `/products/${selected.id}`)} target="_blank" rel="noopener">
              Visa produktsidan <ArrowUpRight size={16} className="ml-1" aria-hidden="true" />
            </Link>}
          </header>
          <nav aria-label="Produktinställningar" className="flex flex-wrap gap-x-1 border-b border-[#E2D9CF]">
            {tabs.map(([key, label]) => (
              <Link key={key} href={href(selected.id, key)} aria-current={tab === key ? "page" : undefined}
                className="border-b-[3px] border-transparent px-2.5 py-3 text-sm font-bold text-[#5E554D] hover:text-[#1F1B17] aria-[current=page]:border-[#F26B1D] aria-[current=page]:text-[#1F1B17] sm:px-4">
                {label}
              </Link>
            ))}
          </nav>
        </> : <h1 id="product-heading">Ny produkt</h1>}
        {status && <p role="status" className="rounded-xl bg-[#FDEBDD] p-4">{status}</p>}

        {(!selected || tab === "produkt") && <ProductForm key={selected?.id ?? "new"} lang={lang} product={selected} />}
        {selected && tab === "priser" && pricing && <PricingPanel lang={lang} product={selected} products={products}
          companies={pricing[0].data ?? []} rules={relevantRules ?? []}
          editing={relevantRules?.find((rule) => rule.id === query.rule)} catalog={pricing[2].data ?? []} />}
        {selected && tab === "innehall" && <div className={panel}>
          <ProductChapterEditor lang={lang} contentLang={contentLang} product={selected}
            openChapter={query.chapter} state={query.chapter ? query.state : undefined} />
          <form key={selected.id} action={saveProductBrandSelection.bind(null, lang, selected.id)}
            className="flex flex-wrap items-end gap-3 border-t border-[#ECE4DB] pt-4">
            <label>Varumärke på produktsidan
              <select name="brand_id" className={control} defaultValue={selected.brand_id ?? ""}>
                <option value="">Butikens logotyp (standard)</option>
                {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
            </label>
            <button className={button}>Spara varumärke</button>
            <Link className="py-2 text-sm underline" href={localizedPath(lang, "/admin/brands")}>Hantera varumärken</Link>
          </form>
        </div>}
        {selected && tab === "lager" && <form key={`${selected.id}:${selected.stock_quantity}`}
          action={saveStock.bind(null, lang, selected.id)} className={panel}>
          <p id="stock-help" className={muted}>Saldot gäller i båda butikerna och räknas i säljförpackningar. Tomt fält stänger av lagerstyrningen.</p>
          <input type="hidden" name="expected_stock" value={selected.stock_quantity ?? ""} />
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="rounded-2xl bg-[#F6F3EF] p-4 text-sm">Lagersaldo
              <input name="stock" type="number" min={0} step={1} max={2147483647}
                aria-describedby="stock-help" className={control} defaultValue={selected.stock_quantity ?? ""} />
            </label>
            <dl className="rounded-2xl bg-[#F6F3EF] p-4"><dt className={muted}>Reserverat</dt>
              <dd className="mt-1 text-2xl font-bold">{selected.stock_reserved}</dd></dl>
            <dl className="rounded-2xl bg-[#FFF3E8] p-4"><dt className={muted}>Kan säljas</dt>
              <dd className="mt-1 text-2xl font-bold">{available ?? "Ej lagerstyrd"}</dd></dl>
          </div>
          <div className="flex justify-end"><button className={button}>Spara saldo</button></div>
        </form>}
      </section>
    </div>
  );
}
