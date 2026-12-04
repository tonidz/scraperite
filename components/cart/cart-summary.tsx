"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/components/cart/cart-provider";
import { useCheckout } from "@/hooks/use-checkout";
import { localizedPath } from "@/i18n/paths";
import { formatCurrency, qualifiesForFreeShipping, SHIPPING_OPTIONS } from "@/lib/stripe/config";

interface CartSummaryProps {
  dict: { checkout: string };
  swedish: boolean;
  subtotal: number;
}

export function CartSummary({ dict, swedish, subtotal }: CartSummaryProps) {
  const cart = useCart();
  const { checkout, isLoading } = useCheckout();
  const lang = swedish ? "sv" : "en";
  const shipping = qualifiesForFreeShipping(subtotal) ? 0 : SHIPPING_OPTIONS[0].amount;

  return (
    <div className="grid shrink-0 gap-2 border-t border-[#ECE4DB] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:gap-3 sm:px-6 sm:pt-5">
      <div className="flex items-baseline justify-between gap-4 text-[17px]">
        <span>{swedish ? "Delsumma" : "Subtotal"}</span>
        <strong className="[font-family:var(--font-bricolage)] text-[28px] leading-none">{formatCurrency(subtotal / 100)}</strong>
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 text-sm text-[#5E554D]">
        <span>{swedish ? "Inkl. moms." : "Includes VAT."}</span>
        {cart.items.length > 0 && <span>{swedish ? "Frakt" : "Shipping"} {formatCurrency(shipping / 100)}</span>}
      </p>
      <div className="flex gap-[3px]">
        <button type="button" className="min-h-[60px] flex-1 rounded-l-full rounded-r-md bg-[#1F1B17] px-3 font-semibold text-white hover:bg-[#39312A]"
          onClick={() => cart.setCartOpen(false)}>
          {swedish ? "Stäng" : "Close"}
        </button>
        <button type="button" className="brand-button flex min-h-[60px] min-w-0 flex-[2.2] items-center justify-center gap-2.5 rounded-l-md rounded-r-full px-3 font-bold disabled:opacity-50 sm:text-lg"
          onClick={checkout} disabled={cart.items.length === 0 || isLoading}>
          <Lock size={18} className="shrink-0" aria-hidden="true" />
          {isLoading ? (swedish ? "Öppnar kassan…" : "Opening checkout…") : dict.checkout}
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-[#5E554D]">
        <span>{swedish ? "Säker betalning via Stripe" : "Secure payment via Stripe"}</span>
        <Link href={localizedPath(lang, "/purchase-terms")} onClick={() => cart.setCartOpen(false)}
          className="underline underline-offset-2">
          {swedish ? "Köpvillkor och ångerrätt" : "Terms of sale and right to withdraw"}
        </Link>
      </div>
    </div>
  );
}
