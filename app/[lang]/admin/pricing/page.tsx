import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listProductBrands } from "@/lib/product-brands";
import { getStaffUser } from "@/lib/resellers";
import { availableStock, listShopProducts, type ShopProduct } from "@/lib/shop-catalog";
import { formatCurrency } from "@/lib/stripe/config";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { addPackage, deleteDiscount, saveCatalogPrice, saveDiscount, saveProduct, saveProductBrandSelection, savePublicPrice, saveStock } from "./actions";

import { ProductChapterEditor } from "./product-chapter-editor";

const control = "mt-1 block w-full rounded-lg border border-[#D5C9BE] bg-white px-3 py-2";
const button = "self-end rounded-full brand-button px-4 py-2 font-semibold";
const panel = "space-y-4 rounded-2xl border border-[#ECE4DB] bg-white p-5 sm:p-6";
const moneyInput = (amount: number) => String(amount / 100).replace(".", ",");

const messages: Record<string, string> = {
  saved: "Ändringarna är sparade.",
  brand_saved: "Produktens varumärke är sparat.",
  brand: "Välj ett varumärke i listan.",
  chapter_input: "Välj ett giltigt produktavsnitt.",
  input: "Kontrollera uppgifterna. En generell mängdrabatt kräver ett minsta antal på två.",
  price: "Kampanjpriset måste vara större än noll och lägre än ordinarie pris.",
  stock_input: "Ange lagersaldot som ett heltal från noll, eller lämna fältet tomt för att stänga av lagerstyrningen.",
  stock_reserved: "Lagersaldot måste täcka det antal som redan är reserverat i kassan.",
  stock_changed: "Lagersaldot har ändrats sedan sidan öppnades. Kontrollera det aktuella saldot och försök igen.",
  error: "Ändringen kunde inte sparas. Försök igen.",
};

function ProductForm({ lang, product }: { lang: string; product?: ShopProduct }) {
  return (
    <form action={saveProduct.bind(null, lang, product?.id ?? "")} className="grid gap-3 sm:grid-cols-2">
      <label>Namn<input name="name" className={control} required maxLength={250} defaultValue={product?.name} /></label>
      <label>Artikelnummer<input name="sku" className={control} maxLength={120}
        defaultValue={product?.metadata.sku || product?.metadata.SKU || product?.metadata.article_number} /></label>
      <label>Serie<input name="series" className={control} maxLength={120} defaultValue={product?.metadata.series} /></label>
      {!product && <label>Ordinarie pris (kr)<input name="amount" className={control} required inputMode="decimal" /></label>}
      {product && <label className="self-end py-2"><input name="active" type="checkbox" defaultChecked={product.active} /> Visas i webbshoppen</label>}
      <label className="sm:col-span-2">Beskrivning
        <textarea name="description" rows={3} className={control} maxLength={12000} defaultValue={product?.description ?? ""} />
      </label>
      <label className="sm:col-span-2">Bildadresser, en per rad
        <textarea name="images" rows={2} className={control} defaultValue={product?.images.join("\n")} />
      </label>
      <div><button className={button}>{product ? "Spara produkt" : "Skapa utkast"}</button></div>
    </form>
  );
}

export default async function PricingPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ product?: string; state?: string; rule?: string; contentLang?: string; chapter?: string }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const client = getSupabaseAdmin();
  const [products, brands, companies, rules] = await Promise.all([
    listShopProducts(true),
    listProductBrands(),
    client.from("reseller_applications").select("id,company_name,email").eq("status", "approved").order("company_name"),
    client.from("reseller_discount_rules").select("*").order("min_quantity").order("id"),
  ]);
  if (companies.error || rules.error) throw new Error("Could not load reseller pricing");
  const sorted = products.slice().sort((a, b) => a.name.localeCompare(b.name, "sv"));
  const selected = sorted.find((product) => product.id === searchParams.product) ?? sorted[0];
  const shopProduct = selected;
  const selectedHref = selected ? `?product=${selected.id}` : "?";
  const productNames = new Map(products.map((product) => [product.id, product.name]));
  const companyNames = new Map(companies.data.map((company) => [company.id, company.company_name]));
  const editing = rules.data.find((rule) => rule.id === searchParams.rule);
  const catalog = selected ? await client.from("reseller_catalog_prices").select("*")
    .eq("stripe_product_id", selected.id).order("package_sku").order("price_level") : null;
  if (catalog?.error) throw new Error("Could not load catalog prices");
  const existingLevels = Array.from(new Set((catalog?.data ?? [])
    .map((row) => row.price_level).filter((level) => level === "A" || level === "B" || level === "C")));

  return (
    <section className="min-h-screen bg-[#FBF8F4] px-5 py-10 text-[#1F1B17]">
      <div className="mx-auto max-w-[1096px] space-y-6">
        <h1 className="text-4xl font-extrabold">Produkter &amp; priser</h1>
        {searchParams.state && !searchParams.chapter && !["brand", "brand_saved"].includes(searchParams.state) && messages[searchParams.state] &&
          <p role="status" className="rounded-xl bg-[#FDEBDD] p-4">{messages[searchParams.state]}</p>}

        {sorted.length > 0 && <section className={panel}>
          <h2 className="text-2xl font-bold">Produktlista</h2>
          <p className="text-sm" id="stock-help">Saldot gäller i båda butikerna och räknas i säljförpackningar. Tomt fält stänger av lagerstyrningen.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b">
                <tr>
                  <th scope="col" className="px-3 py-2">Produkt</th>
                  <th scope="col" className="px-3 py-2">Lagersaldo</th>
                  <th scope="col" className="px-3 py-2">Reserverat</th>
                  <th scope="col" className="px-3 py-2">Kan säljas</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sorted.map((product) => {
                  const available = availableStock(product);
                  return <tr key={product.id} className={product.id === selected?.id ? "bg-[#FBF8F4]" : undefined}>
                    <th scope="row" className="px-3 py-2">
                      <Link href={`?product=${product.id}#produkt`} className="font-semibold underline">{product.name}</Link>
                      <span className="block font-normal text-[#5E554D]">
                        {[product.metadata.sku || product.metadata.SKU || product.metadata.article_number,
                          product.active ? null : "Utkast"].filter(Boolean).join(" · ")}
                      </span>
                    </th>
                    <td className="px-3 py-2">
                      <form key={`${product.id}:${product.stock_quantity}`} action={saveStock.bind(null, lang, product.id)} className="flex items-center gap-2">
                        <input type="hidden" name="expected_stock" value={product.stock_quantity ?? ""} />
                        <input type="number" min={0} step={1} max={2147483647} name="stock" defaultValue={product.stock_quantity ?? ""}
                          aria-label={`Lagersaldo för ${product.name}`} aria-describedby="stock-help" className="w-24 rounded-lg border px-2 py-1.5" />
                        <button className="rounded-full border bg-white px-3 py-1.5">Spara</button>
                      </form>
                    </td>
                    <td className="px-3 py-2">{product.stock_reserved}</td>
                    <td className="px-3 py-2">{available === 0 ? "Slut i lager" : available ?? "Ej lagerstyrd"}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>}

        {shopProduct && <section className={`${panel} scroll-mt-24`} id="produkt">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">Webbshop · {shopProduct.name}</h2>
            {shopProduct.active && <Link className="underline" href={localizedPath(lang, `/products/${shopProduct.id}`)}>Visa produktsidan</Link>}
          </div>
          <ProductForm key={shopProduct.id} lang={lang} product={shopProduct} />
          <ProductChapterEditor lang={lang} contentLang={searchParams.contentLang === "en" ? "en" : "sv"}
            product={shopProduct} openChapter={searchParams.chapter} state={searchParams.chapter ? searchParams.state : undefined} />
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-lg font-bold">Varumärke på produktsidan</h3>
            <form key={shopProduct.id} action={saveProductBrandSelection.bind(null, lang, shopProduct.id)}
              className="flex flex-wrap items-end gap-3">
              <label>Varumärke
                <select name="brand_id" className={control} defaultValue={shopProduct.brand_id ?? ""}>
                  <option value="">Butikens logotyp (standard)</option>
                  {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                </select>
              </label>
              <button className={button}>Spara varumärke</button>
              <Link className="py-2 underline" href={localizedPath(lang, "/admin/brands")}>Hantera varumärken</Link>
            </form>
            {searchParams.state === "brand_saved" && <p role="status">{messages.brand_saved}</p>}
            {searchParams.state === "brand" && <p role="status">{messages.brand}</p>}
          </div>
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-lg font-bold">Publika priser</h3>
            <p className="text-sm">Lämna kampanjpriset tomt för att ta ordinarie pris i kassan.</p>
            {shopProduct.packages.length === 0 && <p>Produkten har ingen förpackning med pris ännu.</p>}
            {shopProduct.packages.map((pack) => <form key={pack.id} action={savePublicPrice.bind(null, lang, shopProduct.id, pack.id)}
              className="grid items-end gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <label>Förpackning<input name="label" className={control} maxLength={120} defaultValue={pack.label ?? ""}
                placeholder={pack.id === shopProduct.default_price_id ? "Ordinarie förpackning" : undefined} /></label>
              <label>Ordinarie pris (kr)<input name="amount" className={control} inputMode="decimal" required defaultValue={moneyInput(pack.unit_amount)} /></label>
              <label>Kampanjpris (kr)<input name="sale" className={control} inputMode="decimal" defaultValue={pack.sale_amount === null ? "" : moneyInput(pack.sale_amount)} /></label>
              <div className="grid gap-2">
                {pack.id !== shopProduct.default_price_id && <label className="text-sm"><input name="active" type="checkbox" defaultChecked={pack.active} /> Tillgänglig</label>}
                <button className={button}>Spara pris</button>
              </div>
            </form>)}
            <details>
              <summary className="cursor-pointer font-semibold">Lägg till förpackning</summary>
              <form action={addPackage.bind(null, lang, shopProduct.id)} className="mt-2 flex flex-wrap items-end gap-3">
                <label>Namn<input name="label" className={control} required maxLength={120} /></label>
                <label>Ordinarie pris (kr)<input name="amount" className={control} required inputMode="decimal" /></label>
                <button className={button}>Lägg till</button>
              </form>
            </details>
          </div>
        </section>}

        <details className={panel}><summary className="cursor-pointer text-lg font-bold">Lägg till produkt</summary>
          <div className="mt-4"><ProductForm lang={lang} /></div>
        </details>

        {selected && <section className={panel}>
          <h2 className="text-2xl font-bold">Katalogpris · {selected.name}</h2>
          <p className="text-sm">Ange företagets gemensamma grundpris exkl. moms per produkt och förpackning.</p>
          <form key={selected.id} action={saveCatalogPrice.bind(null, lang)} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="product" value={selected.id} />
            <label>Artikelnummer / förpackning<input className={control} name="sku" required maxLength={120}
              defaultValue={selected.metadata.sku || selected.metadata.SKU || selected.metadata.article_number} /></label>
            {existingLevels.length > 0 && <label>Grundpris
              <select className={control} name="level" defaultValue="standard">
                <option value="standard">Gemensamt grundpris</option>
                {existingLevels.map((level) => <option key={level} value={level}>Befintlig nivå {level}</option>)}
              </select>
            </label>}
            <label>Pris (kr)<input className={control} name="amount" inputMode="decimal" required /></label>
            <label className="py-2"><input type="checkbox" name="active" defaultChecked /> Tillgänglig</label>
            <button className={button}>Spara katalogpris</button>
          </form>
          {!!catalog?.data?.length && <ul className="divide-y border-t text-sm">
            {catalog.data.map((row) => <li className="py-2" key={`${row.package_sku}:${row.price_level}`}>
              {row.package_sku} · {row.price_level === "standard" ? "Grundpris" : `Nivå ${row.price_level}`} · {formatCurrency(row.unit_amount_ex_vat / 100)} exkl. moms{row.active ? "" : " · dold"}
            </li>)}
          </ul>}
        </section>}

        <section className={panel} id="rabatter">
          <h2 className="text-2xl font-bold">Mängdrabatter och kundavtal</h2>
          <p className="text-sm">Mängdrabatter räknas på antalet per orderrad. Ange 1 för ett kundavtal som gäller från första enheten. Ett avtal för en produkt gäller före kundens katalogavtal. Om kunden också når en mängdgräns gäller den högsta av rabatterna.</p>
          <form key={editing?.id ?? "new"} action={saveDiscount.bind(null, lang, editing?.id ?? "")} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="selected_product" value={selected?.id ?? ""} />
            <label>Företagskund
              <select className={control} name="company" defaultValue={editing?.application_id ?? ""}>
                <option value="">Alla godkända · mängdrabatt</option>
                {companies.data.map((company) => <option key={company.id} value={company.id}>{company.company_name} · {company.email}</option>)}
              </select>
            </label>
            <label>Gäller för
              <select className={control} name="product" defaultValue={editing?.stripe_product_id ?? ""}>
                <option value="">Hela katalogen</option>
                {sorted.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            <label>Minsta antal per rad<input className={control} name="minimum" type="number" min={1} max={999999}
              required placeholder="30" defaultValue={editing?.min_quantity ?? ""} /></label>
            <label>Rabatt (%)<input className={control} name="discount" inputMode="decimal" required
              defaultValue={editing ? moneyInput(editing.discount_bps) : ""} /></label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button className={button}>Spara rabatt</button>
              {editing && <Link href={`${selectedHref}#rabatter`} className="underline">Avbryt</Link>}
            </div>
          </form>
          {!!rules.data.length && <ul className="divide-y border-t text-sm">
            {rules.data.map((rule) => <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span>{rule.application_id ? companyNames.get(rule.application_id) ?? "Tidigare kund" : "Alla godkända"} · {rule.stripe_product_id ? productNames.get(rule.stripe_product_id) ?? rule.stripe_product_id : "Hela katalogen"} · {rule.min_quantity > 1 ? `${rule.min_quantity}+ st · ` : ""}{moneyInput(rule.discount_bps)} %</span>
              <div className="flex gap-4">
                <Link className="underline" href={`${selectedHref}${selected ? "&" : ""}rule=${rule.id}#rabatter`}>Ändra</Link>
                <form action={deleteDiscount.bind(null, lang, selected?.id ?? "", rule.id)}>
                  <button className="underline">Ta bort</button>
                </form>
              </div>
            </li>)}
          </ul>}
        </section>
      </div>
    </section>
  );
}
