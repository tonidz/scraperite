"use client";

import { ArrowRight } from "lucide-react";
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
      <button type="button" className="flex min-h-[3.75rem] items-center justify-center gap-2.5 rounded-full bg-[#B0470D] px-5 text-lg font-bold text-white hover:bg-[#983A09] disabled:opacity-50"
        onClick={checkout} disabled={cart.items.length === 0 || isLoading}>
        {isLoading ? (swedish ? "Öppnar kassan…" : "Opening checkout…") : dict.checkout}
        <ArrowRight size={20} aria-hidden="true" />
      </button>
      <button type="button" className="min-h-[3.25rem] rounded-full border border-[#1F1B17] bg-white px-5 font-semibold hover:bg-[#FBF8F4]"
        onClick={() => cart.setCartOpen(false)}>
        {swedish ? "Fortsätt handla" : "Continue shopping"}
      </button>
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
