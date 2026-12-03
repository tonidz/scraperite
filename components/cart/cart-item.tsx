"use client";

import Image from "next/image";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { formatCurrency } from "@/lib/stripe/config";
import type { CartItem as Item } from "@/types/product";

interface CartItemProps {
  item: Item;
  dict: { remove: string; quantity: string };
  swedish: boolean;
}

export function CartItem({ item, dict, swedish }: CartItemProps) {
  const cart = useCart();
  const changeQuantity = (delta: number) => cart.updateQuantity(item.id, item.quantity + delta, item.priceId);

  return (
    <article className="flex gap-4 border-b border-[#ECE4DB] py-4">
      {item.image && (
        <div className="relative h-20 w-20 shrink-0 rounded-2xl bg-[#FBF8F4]">
          <Image src={item.image} alt="" fill sizes="80px" className="object-contain p-2" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{item.name}</h3>
          <button type="button" aria-label={`${dict.remove} ${item.name}`}
            className="-mr-2 -mt-2 grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-[#FBF8F4]"
            onClick={() => cart.removeItem(item.id, item.priceId)}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
        {item.packageLabel && <p className="text-sm text-[#5E554D]">{item.packageLabel}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center rounded-full border border-[#ECE4DB]" role="group" aria-label={dict.quantity}>
            <button type="button" aria-label={swedish ? "Minska antal" : "Decrease quantity"}
              className="grid h-8 w-8 place-items-center disabled:opacity-40"
              onClick={() => changeQuantity(-1)} disabled={item.quantity <= 1}>
              <Minus size={14} aria-hidden="true" />
            </button>
            <output className="min-w-6 text-center font-semibold" aria-live="polite">{item.quantity}</output>
            <button type="button" aria-label={swedish ? "Öka antal" : "Increase quantity"}
              className="grid h-8 w-8 place-items-center" onClick={() => changeQuantity(1)}>
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
          <strong>{formatCurrency(item.price * item.quantity)}</strong>
        </div>
      </div>
    </article>
  );
}
