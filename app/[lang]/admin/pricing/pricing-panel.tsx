import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { shopPackageAmount, type ShopProduct } from "@/lib/shop-catalog";
import { formatCurrency } from "@/lib/stripe/config";
import { addPackage, deleteDiscount, saveCatalogPrice, saveDiscount, savePublicPrice } from "./actions";
import { DiscountEditor, type DiscountRule } from "./discount-editor";
import { button, control, moneyInput, muted, panel, productSku } from "./product-controls";

type CatalogPrice = { package_sku: string; price_level: string; unit_amount_ex_vat: number; active: boolean };
type Company = { id: string; company_name: string; email: string };

export function PricingPanel({ lang, product, products, companies, rules, editing, catalog }: {
  lang: string;
  product: ShopProduct;
  products: ShopProduct[];
  companies: Company[];
  rules: DiscountRule[];
  editing?: DiscountRule;
  catalog: CatalogPrice[];
}) {
  const productNames = new Map(products.map(({ id, name }) => [id, name]));
  const companyNames = new Map(companies.map(({ id, company_name }) => [id, company_name]));
  const mainPack = product.packages.find(({ id, active }) => id === product.default_price_id && active);
  const baseRows = catalog.filter((row) => row.price_level === "standard" && row.active);
  const standardPrice = (baseRows.find((row) => row.package_sku === productSku(product)) ?? (baseRows.length === 1 ? baseRows[0] : undefined))?.unit_amount_ex_vat ?? null;
  const best = rules.filter((rule) => !rule.application_id && rule.min_quantity > 1)
    .reduce<DiscountRule | undefined>((top, rule) => !top || rule.discount_bps > top.discount_bps ? rule : top, undefined);
  const bestPrice = standardPrice !== null && best ? Math.round(standardPrice * (10000 - best.discount_bps) / 10000) : null;
  const price = (amount: number | null) => amount === null ? "–" : formatCurrency(amount / 100);
  const selectedHref = `?product=${encodeURIComponent(product.id)}&tab=priser`;
  const existingLevels = Array.from(new Set(catalog.map(({ price_level }) => price_level)
    .filter((level) => level === "A" || level === "B" || level === "C")));
  const editableCatalog = catalog.length ? catalog : [null];

  return (
    <div className="space-y-5">
      <dl className="grid overflow-hidden rounded-2xl sm:grid-cols-3">
        {[
          { label: "Webbshop", amount: mainPack ? shopPackageAmount(mainPack) : null, note: mainPack?.tax_behavior === "exclusive" ? "exkl. moms · privatkund" : "inkl. moms · privatkund" },
          { label: "Katalogpris", amount: standardPrice, note: "exkl. moms · gemensamt grundpris" },
          { label: "Bästa volympris", amount: bestPrice, note: bestPrice !== null && best
            ? `exkl. moms · ${best.min_quantity}+ st, −${moneyInput(best.discount_bps)} %` : "Gemensam mängdrabatt" },
        ].map(({ label, amount, note }, index) => (
          <div key={label} className={`space-y-1 p-4 ${index === 0 ? "bg-[#FDEBDD]" : index === 2 ? "bg-[#E7F0E9]" : "bg-white"}`}>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#5E554D]">{label}</dt>
            <dd className="font-[family-name:var(--font-bricolage)] text-[26px] font-extrabold leading-tight">{price(amount)}</dd>
            <dd className="text-xs text-[#5E554D]">{note}</dd>
          </div>
        ))}
      </dl>
      <section className={panel} aria-labelledby="public-prices">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold" id="public-prices">Publika priser</h2>
          <p className={muted}>Webbshoppen</p>
        </div>
        <p className={muted}>Ange det lägsta priset som förpackningen haft under de 30 dagarna före sänkningen, eller sedan säljstart om perioden är kortare. Det priset visas överstruket på produktsidan. Lämna kampanjpriset tomt för att avsluta kampanjen.</p>
        {product.packages.length === 0 && <p>Produkten har ingen förpackning med pris ännu.</p>}
        {product.packages.map((pack) => <form key={`${pack.id}:${pack.unit_amount}:${pack.sale_amount}:${pack.sale_reference_amount}:${pack.label}:${pack.active}`} action={savePublicPrice.bind(null, lang, product.id, pack.id)}
          className="grid items-end gap-3 rounded-2xl border border-[#ECE4DB] p-3 sm:grid-cols-2">
          <label>Förpackning<input name="label" className={control} maxLength={120} defaultValue={pack.label ?? ""}
            placeholder={pack.id === product.default_price_id ? "Ordinarie förpackning" : undefined} /></label>
          <label>Ordinarie pris (kr)<input name="amount" className={control} inputMode="decimal" required defaultValue={moneyInput(pack.unit_amount)} /></label>
          <label>Kampanjpris (kr)<input name="sale" className={control} inputMode="decimal" placeholder="Tomt = ordinarie" defaultValue={pack.sale_amount === null ? "" : moneyInput(pack.sale_amount)} /></label>
          <label>Tidigare lägsta pris (kr)
            <input name="sale_reference" className={control} inputMode="decimal"
              defaultValue={pack.sale_reference_amount == null ? "" : moneyInput(pack.sale_reference_amount)} />
          </label>
          {pack.sale_amount !== null && pack.sale_reference_amount == null &&
            <p className={`${muted} sm:col-span-2`}>Ange tidigare lägsta pris för att visa kampanjmärkningen på produktsidan.</p>}
          <div className="grid gap-2 sm:col-span-2 sm:justify-end">
            {pack.id !== product.default_price_id && <label className="text-sm"><input name="active" type="checkbox" defaultChecked={pack.active} /> Tillgänglig</label>}
            <button className={button}>Spara pris</button>
          </div>
        </form>)}
        <details>
          <summary className="cursor-pointer font-semibold">+ Lägg till förpackning</summary>
          <form action={addPackage.bind(null, lang, product.id)} className="mt-2 flex flex-wrap items-end gap-3">
            <label>Namn<input name="label" className={control} required maxLength={120} /></label>
            <label>Ordinarie pris (kr)<input name="amount" className={control} required inputMode="decimal" /></label>
            <button className={button}>Lägg till</button>
          </form>
        </details>
      </section>
      <section className={panel} aria-labelledby="catalog-prices">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold" id="catalog-prices">Katalogpris</h2>
          <p className={muted}>Grundpris för återförsäljare · exkl. moms</p>
        </div>
        {editableCatalog.map((row) => (
          <form key={row ? `${row.package_sku}:${row.price_level}` : "new"} action={saveCatalogPrice.bind(null, lang)}
            className="grid items-end gap-3 rounded-2xl border border-[#ECE4DB] p-3 sm:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="product" value={product.id} />
            {row ? <>
              <div><strong>{row.package_sku}</strong><p className={muted}>{row.price_level === "standard" ? mainPack?.label ?? "Grundpris" : `Nivå ${row.price_level}`}</p></div>
              <input type="hidden" name="sku" value={row.package_sku} />
              <input type="hidden" name="level" value={row.price_level} />
            </> : <label>Artikelnummer / förpackning<input className={control} name="sku" required maxLength={120} defaultValue={productSku(product)} /></label>}
            <label>Pris (kr)<input className={control} name="amount" inputMode="decimal" required
              defaultValue={row ? moneyInput(row.unit_amount_ex_vat) : ""} /></label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm"><input type="checkbox" name="active" defaultChecked={row?.active ?? true} /> Tillgänglig</label>
              <button className={button}>Spara katalogpris</button>
            </div>
          </form>
        ))}
        {catalog.length > 0 && <details>
          <summary className="w-fit cursor-pointer list-none rounded-full border border-[#E2D9CF] px-4 py-2 text-sm font-bold">+ Lägg till katalogpris</summary>
          <form action={saveCatalogPrice.bind(null, lang)} className="mt-3 flex flex-wrap items-end gap-3">
            <input type="hidden" name="product" value={product.id} />
            <label>Artikelnummer / förpackning<input className={control} name="sku" required maxLength={120} /></label>
            {existingLevels.length > 0 && <label>Prisnivå<select className={control} name="level" defaultValue="standard">
              <option value="standard">Gemensamt grundpris</option>
              {existingLevels.map((level) => <option key={level} value={level}>Befintlig nivå {level}</option>)}
            </select></label>}
            <label>Pris (kr)<input className={control} name="amount" inputMode="decimal" required /></label>
            <label className="py-2"><input type="checkbox" name="active" defaultChecked /> Tillgänglig</label>
            <button className={button}>Spara katalogpris</button>
          </form>
        </details>}
      </section>
      <section className={`${panel} scroll-mt-6`} id="rabatter" aria-labelledby="discounts">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold" id="discounts">Rabatter och kundavtal</h2>
          <p className={muted}>{rules.length} {rules.length === 1 ? "aktiv regel" : "aktiva regler"}</p>
        </div>
        <ol className="grid gap-2 rounded-2xl bg-[#FFF3E8] p-3 text-sm lg:grid-cols-3">
          {[
            "Mängdrabatt räknas på antal per orderrad.",
            "Ett produktavtal gäller före kundens katalogavtal.",
            "Den högsta procentrabatten används. Ett fast kundpris gäller vid alla antal.",
          ].map((text, index) => <li key={text} className="flex gap-2">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#FDEBDD] font-bold text-[#9A3D12]">{index + 1}</span>{text}
          </li>)}
        </ol>
        {rules.length > 0 && <ul className="divide-y divide-[#ECE4DB]">
          {rules.map((rule) => <li key={rule.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
            <span className="rounded-full bg-[#F6F3EF] px-2.5 py-1 text-xs font-bold">{rule.application_id ? "Kundavtal" : "Mängdrabatt"}</span>
            <div className="min-w-0 flex-1">
              <strong>{rule.application_id ? companyNames.get(rule.application_id) ?? "Tidigare kund" : "Alla godkända"}</strong>
              <p className={muted}>{rule.stripe_product_id ? productNames.get(rule.stripe_product_id) ?? "Produkt" : "Hela katalogen"}</p>
            </div>
            <span>{rule.min_quantity > 1 ? `${rule.min_quantity}+ st` : "från 1 st"}</span>
            <strong>{rule.fixed_unit_amount_ex_vat == null ? `−${moneyInput(rule.discount_bps)} %`
              : `${price(rule.fixed_unit_amount_ex_vat)} exkl. moms`}</strong>
            <Link aria-label="Ändra regel" title="Ändra regel" className="grid size-10 place-items-center rounded-full hover:bg-[#F6F3EF]"
              href={`${selectedHref}&rule=${rule.id}#rabatter`}><Pencil size={16} aria-hidden="true" /></Link>
            <details className="relative">
              <summary aria-label="Ta bort regel" title="Ta bort regel" className="grid size-10 cursor-pointer list-none place-items-center rounded-full hover:bg-[#FFF3E8]">
                <Trash2 size={16} aria-hidden="true" />
              </summary>
              <form action={deleteDiscount.bind(null, lang, product.id, rule.id)} className="absolute right-0 z-10 mt-1 min-w-max rounded-xl border bg-white p-2 shadow">
                <button className="rounded-lg px-3 py-2 text-sm font-bold text-[#9A3D12] hover:bg-[#FFF3E8]">Bekräfta borttagning</button>
              </form>
            </details>
          </li>)}
        </ul>}
        <DiscountEditor key={`${product.id}:${editing?.id ?? "new"}`} save={saveDiscount.bind(null, lang, editing?.id ?? "")}
          selectedProduct={product.id} products={products.map(({ id, name }) => ({ id, name }))} editing={editing}
          companies={companies.map(({ id, company_name, email }) => ({ id, name: `${company_name} · ${email}` }))}
          standardPrice={baseRows.length === 1 ? standardPrice : null} cancelHref={`${selectedHref}#rabatter`} />
      </section>
    </div>
  );
}
