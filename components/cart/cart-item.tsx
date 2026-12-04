"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { localizedPath } from "@/i18n/paths";
import { formatCurrency } from "@/lib/stripe/config";
import type { CartItem as Item } from "@/types/product";

interface CartItemProps {
  item: Item;
  dict: { remove: string; quantity: string };
  swedish: boolean;
}

const colors = [
  { pattern: /\b(?:mix|mixed)\b/i, sv: "Mix", en: "Mix", swatch: "linear-gradient(90deg, #F26B1D 33%, #E6B122 33% 66%, #326C9D 66%)" },
  { pattern: /\borange\b/i, sv: "Orange", en: "Orange", swatch: "#F26B1D" },
  { pattern: /\b(?:gul|yellow)\b/i, sv: "Gul", en: "Yellow", swatch: "#E6B122" },
  { pattern: /(?:^|[^\p{L}])(?:blå|blue)(?:[^\p{L}]|$)/iu, sv: "Blå", en: "Blue", swatch: "#326C9D" },
  { pattern: /\b(?:svart|black)\b/i, sv: "Svart", en: "Black", swatch: "#25221F" },
];

export function CartItem({ item, dict, swedish }: CartItemProps) {
  const cart = useCart();
  const close = () => cart.setCartOpen(false);
  const changeQuantity = (delta: number) => cart.updateQuantity(item.id, item.quantity + delta, item.priceId);
  const href = localizedPath(swedish ? "sv" : "en", `/products/${item.id}`);
  const color = colors.find(({ pattern }) => pattern.test(item.name));
  const chip = "inline-flex items-center gap-1.5 rounded-full border border-[#ECE4DB] bg-white px-2.5 py-0.5 text-xs font-semibold";

  return (
    <article className="flex shrink-0 gap-3.5 rounded-[20px] border border-[#F1EAE2] bg-[#FBF8F4] p-3.5">
      {item.image && (
        <Link href={href} aria-label={item.name} onClick={close}
          className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-[#ECE4DB] bg-white min-[421px]:size-24">
          <Image src={item.image} alt="" fill sizes="(max-width: 420px) 80px, 96px" className="object-contain p-1.5" />
        </Link>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="break-words [font-family:var(--font-bricolage)] text-[17px] font-extrabold leading-[1.15] tracking-tight">
            <Link href={href} onClick={close} className="hover:underline">{item.name}</Link>
          </h3>
          <button type="button" aria-label={`${dict.remove} ${item.name}`}
            className="-mr-2.5 -mt-2.5 grid size-11 shrink-0 place-items-center rounded-full text-[#5E554D] hover:bg-white"
            onClick={() => cart.removeItem(item.id, item.priceId)}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
        {(color || item.packageLabel) && <div className="flex flex-wrap gap-1.5">
          {color && <span className={chip}>
            <span className="size-2.5 rounded-full" aria-hidden="true" style={{ background: color.swatch }} />
            {swedish ? color.sv : color.en}
          </span>}
          {item.packageLabel && <span className={`${chip} text-[#4A423B]`}>{item.packageLabel}</span>}
        </div>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
          <div className="flex items-center rounded-full border border-[#E2D9CF] bg-white" role="group" aria-label={dict.quantity}>
            <button type="button" aria-label={`${swedish ? "Minska antal" : "Decrease quantity"} ${item.name}`}
              className="grid size-11 place-items-center rounded-full hover:bg-[#FBF8F4] disabled:opacity-40"
              onClick={() => changeQuantity(-1)} disabled={item.quantity <= 1}>
              <Minus size={16} aria-hidden="true" />
            </button>
            <output className="min-w-[22px] text-center text-sm font-bold" aria-live="polite">{item.quantity}</output>
            <button type="button" aria-label={`${swedish ? "Öka antal" : "Increase quantity"} ${item.name}`}
              className="grid size-11 place-items-center rounded-full hover:bg-[#FBF8F4]" onClick={() => changeQuantity(1)}>
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="ml-auto grid justify-items-end whitespace-nowrap leading-tight">
            <strong className="[font-family:var(--font-bricolage)] text-[19px]">{formatCurrency(item.price * item.quantity)}</strong>
            <span className="text-xs text-[#5E554D]">{formatCurrency(item.price)}{swedish ? "/st" : "/unit"}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
