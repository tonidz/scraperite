"use client";

import { useState } from "react";
import { MAX_FEATURED_PRODUCTS } from "@/lib/catalog";

export function FeaturedProductsFields({ count, slots, products, controlClassName }: {
  count: number;
  slots: string[];
  products: { id: string; name: string }[];
  controlClassName: string;
}) {
  const [visibleCount, setVisibleCount] = useState(count);
  const [selection, setSelection] = useState(() => {
    const ids = new Set(products.map(product => product.id));
    return Array.from({ length: MAX_FEATURED_PRODUCTS }, (_, index) => ids.has(slots[index]) ? slots[index] : "");
  });

  function selectProduct(index: number, id: string) {
    setSelection(previous => {
      const updated = previous.slice();
      const other = id ? updated.findIndex((previousId, position) => position !== index && previousId === id) : -1;
      if (other !== -1) updated[other] = updated[index];
      updated[index] = id;
      return updated;
    });
  }

  return <>
    <label className="sm:col-span-2">Antal kort
      <select name="featured_count" value={visibleCount} onChange={(event) => setVisibleCount(Number(event.target.value))}
        className={`${controlClassName} max-w-36`}>
        {Array.from({ length: MAX_FEATURED_PRODUCTS + 1 }, (_, count) => <option key={count} value={count}>{count}</option>)}
      </select>
    </label>
    {selection.map((id, index) => {
      const name = `featured_${index + 1}`;
      return index < visibleCount ? (
        <label key={name}>Kort {index + 1}
          <select name={name} value={id} onChange={(event) => selectProduct(index, event.target.value)} className={controlClassName}>
            <option value="">Automatiskt</option>
            {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        </label>
      ) : <input key={name} type="hidden" name={name} value={id} />;
    })}
  </>;
}
