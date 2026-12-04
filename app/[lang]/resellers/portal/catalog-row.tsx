"use client";

import { useState } from "react";
import type { ResellerPrice } from "@/lib/resellers";
import { formatCurrency } from "@/lib/stripe/config";

export function CatalogRow({ price, name, stock, sv, disabled }: {
  price: ResellerPrice;
  name: string;
  stock: number | null;
  sv: boolean;
  disabled: boolean;
}) {
  const [quantity, setQuantity] = useState("");
  const count = Number(quantity);
  let discount = price.discount_bps;
  for (const tier of price.quantity_breaks) {
    if (tier.min_quantity <= count) discount = Math.max(discount, tier.discount_bps);
  }
  const amount = Math.round(price.base_unit_amount_ex_vat * (10000 - discount) / 10000);
  const field = `${price.stripe_product_id}:${price.package_sku}`;
  const vat = sv ? "exkl. moms" : "excl. VAT";
  const maxQuantity = Math.min(stock ?? 999999, 999999);
  const percent = new Intl.NumberFormat(sv ? "sv-SE" : "en", { style: "percent", maximumFractionDigits: 2 });
  let runningDiscount = price.discount_bps;
  const tiers = price.quantity_breaks.filter((tier) => {
    if (tier.discount_bps <= runningDiscount) return false;
    runningDiscount = tier.discount_bps;
    return true;
  });

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 p-4">
      <div>
        <strong>{name}</strong>
        <p className="text-sm text-[#5E554D]">{price.package_sku}</p>
        {stock !== null && <p className="text-sm text-[#5E554D]">{stock === 0
          ? (sv ? "Slut i lager" : "Out of stock")
          : (sv ? `${stock} i lager` : `${stock} in stock`)}</p>}
        {tiers.length > 0 && <ul className="mt-1 text-sm text-[#5E554D]">
          {tiers.map((tier) => <li key={tier.min_quantity}>
            {tier.min_quantity}+ {sv ? "på raden" : "per line"} · {percent.format(tier.discount_bps / 10000)}
          </li>)}
        </ul>}
      </div>
      <div className="text-sm" aria-live="polite">
        <p>{formatCurrency(amount / 100)} / {sv ? "st" : "unit"} {vat}</p>
        {discount > 0 && <p>{percent.format(discount / 10000)} {sv ? "rabatt" : "discount"}</p>}
        {count > 0 && Number.isSafeInteger(count) && count <= maxQuantity &&
          <p className="font-semibold">{formatCurrency(amount * count / 100)} {vat}</p>}
      </div>
      <input aria-label={`${sv ? "Antal" : "Quantity"} ${price.package_sku}`} name={`qty:${field}`}
        type="number" min={0} max={maxQuantity} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)}
        disabled={disabled || stock === 0} className="w-24 rounded-lg border p-2" />
      <input type="hidden" name={`price:${field}`} value={amount} />
    </div>
  );
}
