"use client";

import { localizedPath } from "@/i18n/paths";
import Link from "next/link";

import { useCart } from "@/components/cart/cart-provider";
import { useCheckout } from "@/hooks/use-checkout";
import { formatCurrency, qualifiesForFreeShipping, SHIPPING_OPTIONS } from "@/lib/stripe/config";

interface CartSummaryProps {
  dict: { total: string; checkout: string };
  swedish: boolean;
  subtotal: number;
}

export function CartSummary({ dict, swedish, subtotal }: CartSummaryProps) {
  const cart = useCart();
  const { checkout, isLoading } = useCheckout();
  const lang = swedish ? "sv" : "en";
  const shipping = qualifiesForFreeShipping(subtotal) ? 0 : SHIPPING_OPTIONS[0].amount;

  return (
    <div className="shrink-0 border-t border-[#ECE4DB] py-5">
      <div className="flex items-center justify-between gap-4 text-lg">
        <span>{swedish ? "Delsumma" : "Subtotal"}</span>
        <strong>{formatCurrency(subtotal / 100)}</strong>
      </div>
      {cart.items.length > 0 && <div className="mt-1 flex justify-between gap-4 text-sm">
        <span>{swedish ? "Frakt" : "Shipping"}</span><span>{formatCurrency(shipping / 100)}</span>
      </div>}
      <p className="mt-1 text-sm text-[#5E554D]">{swedish ? "Inkl. moms." : "Includes VAT."}</p>
      <Link href={localizedPath(lang, "/purchase-terms")} onClick={() => cart.setCartOpen(false)}
        className="mt-2 inline-block text-sm underline underline-offset-2">
        {swedish ? "Köpvillkor och ångerrätt" : "Terms of sale and right to withdraw"}
      </Link>
      <button type="button" className="mt-4 min-h-12 w-full rounded-full bg-[#F26B1D] px-5 font-bold text-[#1F1B17] disabled:opacity-50"
        onClick={checkout} disabled={cart.items.length === 0 || isLoading}>
        {isLoading ? (swedish ? "Öppnar kassan…" : "Opening checkout…") : dict.checkout}
      </button>
    </div>
  );
}
