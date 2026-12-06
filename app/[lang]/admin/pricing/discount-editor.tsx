"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/stripe/config";
import { button, control, moneyInput, muted } from "./product-controls";

type Choice = { id: string; name: string };
export type DiscountRule = {
  id: string;
  application_id: string | null;
  stripe_product_id: string | null;
  min_quantity: number;
  discount_bps: number;
  fixed_unit_amount_ex_vat: number | null;
};

export function DiscountEditor({ save, selectedProduct, companies, products, editing, standardPrice, cancelHref }: {
  save: (form: FormData) => Promise<void>;
  selectedProduct: string;
  companies: Choice[];
  products: Choice[];
  editing?: DiscountRule;
  standardPrice: number | null;
  cancelHref: string;
}) {
  const [type, setType] = useState(editing?.application_id ? "customer" : "volume");
  const [company, setCompany] = useState(editing?.application_id ?? "");
  const [product, setProduct] = useState(editing?.stripe_product_id ?? "");
  const [quantity, setQuantity] = useState(editing ? String(editing.min_quantity) : "");
  const [priceMode, setPriceMode] = useState(editing?.fixed_unit_amount_ex_vat != null ? "fixed" : "percent");
  const [discount, setDiscount] = useState(editing ? moneyInput(editing.fixed_unit_amount_ex_vat ?? editing.discount_bps) : "");
  const count = Number(quantity);
  const percent = Number(discount.replace(",", "."));
  const customer = type === "customer";
  const fixed = customer && !!product && priceMode === "fixed";
  const canPreview = standardPrice !== null && !customer && (!product || product === selectedProduct) &&
    Number.isInteger(count) && count >= 2 && count <= 999999 &&
    /^\d{1,3}([.,]\d{1,2})?$/.test(discount) && percent <= 100;
  const unitPrice = canPreview ? Math.round((standardPrice ?? 0) * (10000 - Math.round(percent * 100)) / 10000) : 0;
  const choiceStyle = "rounded-full border border-[#E2D9CF] px-3 py-2 text-sm font-semibold aria-pressed:border-[#F26B1D] aria-pressed:bg-[#FFF3E8]";
  const companyExists = companies.some(({ id }) => id === company);

  return (
    <form action={save} className="space-y-4 rounded-2xl bg-[#F6F3EF] p-4">
      <h3 className="font-bold">{editing ? "Ändra regel" : "Ny regel"}</h3>
      <input type="hidden" name="selected_product" value={selectedProduct} />
      <div className="grid gap-3 sm:grid-cols-2">
        <fieldset>
          <legend className={muted}>Typ</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className={choiceStyle} aria-pressed={!customer} onClick={() => {
              setType("volume");
              if (fixed) { setPriceMode("percent"); setDiscount(""); }
            }}>Mängdrabatt</button>
            <button type="button" className={choiceStyle} aria-pressed={customer} onClick={() => setType("customer")}>Kundavtal</button>
          </div>
        </fieldset>
        <label>Vem
          <select className={control} name="company" required={customer} value={customer ? company : ""} disabled={!customer}
            onChange={(event) => setCompany(event.target.value)}>
            <option value="">{customer ? "Välj återförsäljare" : "Alla godkända återförsäljare"}</option>
            {customer && company && !companyExists && <option value={company} disabled>Tidigare kund</option>}
            {customer && companies.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2">Gäller för
          <select className={control} name="product" value={product} onChange={(event) => {
            setProduct(event.target.value);
            if (!event.target.value && fixed) { setPriceMode("percent"); setDiscount(""); }
          }}>
            <option value="">Hela katalogen</option>
            {products.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {customer && product && <label>Prissättning
          <select className={control} name="price_mode" value={priceMode} onChange={(event) => {
            setPriceMode(event.target.value);
            setDiscount("");
          }}>
            <option value="percent">Procentrabatt</option>
            <option value="fixed">Fast pris</option>
          </select>
        </label>}
        {fixed ? <input type="hidden" name="minimum" value="1" /> : <label>Från antal per rad
          <input className={control} name="minimum" type="number" min={customer ? 1 : 2} max={999999}
            required placeholder={customer ? "1" : "30"} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </label>}
        <label>{fixed ? "Fast pris (kr exkl. moms)" : "Rabatt (%)"}
          <input className={control} name="discount" inputMode="decimal" required placeholder={fixed ? "80" : "15"}
            value={discount} onChange={(event) => setDiscount(event.target.value)} />
        </label>
      </div>
      {canPreview && <p className="text-sm" aria-live="polite">
        {count} st × {formatCurrency((standardPrice ?? 0) / 100)} blir <strong>{formatCurrency(unitPrice / 100)}/st</strong>
        {" · radsumma "}{formatCurrency(unitPrice * count / 100)} exkl. moms.
      </p>}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {editing && <Link href={cancelHref} className="underline">Avbryt</Link>}
        <button className={button} disabled={customer && !companyExists}>Spara regel</button>
      </div>
    </form>
  );
}
