"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/components/cart/cart-provider";
import { FREE_SHIPPING_THRESHOLD, formatCurrency } from "@/lib/stripe/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { bricolage } from "@/lib/fonts";
import type { Dictionary, ValidLocale } from "@/i18n/config";
import { CartItem } from "./cart-item";
import { CartSummary } from "./cart-summary";

export default function CartSheet() {
  const cart = useCart();
  const { lang } = useParams();
  const swedish = lang !== "en";
  const [dict, setDict] = useState<Dictionary | null>(null);

  useEffect(() => {
    let current = true;
    getDictionary(lang as ValidLocale).then((dictionary) => {
      if (current) setDict(dictionary);
    });
    return () => { current = false; };
  }, [lang]);

  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const caption = swedish ? "Fri frakt" : "Free shipping";

  return (
    <Sheet open={cart.isOpen} onOpenChange={cart.setCartOpen}>
      <SheetContent aria-describedby={undefined}
        className={`${bricolage.variable} z-[70] flex h-[100dvh] w-full max-w-[460px] flex-col gap-0 bg-white text-[#1F1B17] sm:max-w-[460px]`}>
        <SheetHeader className="shrink-0 text-left">
          <SheetTitle className="font-[family-name:var(--font-bricolage)] text-[28px] font-extrabold">
            {dict?.cart.title ?? (swedish ? "Varukorg" : "Cart")} <span className="text-xl text-[#5E554D]">({count})</span>
          </SheetTitle>
        </SheetHeader>
        <div className="mt-5 grid shrink-0 gap-2 rounded-2xl bg-[#FBF8F4] p-4 text-sm">
          <p>{remaining === 0 ? (swedish ? "Din order har fri frakt" : "Your order ships free") :
            swedish ? `${formatCurrency(remaining / 100)} kvar till fri frakt` :
              `${formatCurrency(remaining / 100)} to free shipping`}</p>
          <progress aria-label={caption} className="h-2 w-full accent-[#F26B1D]"
            max={FREE_SHIPPING_THRESHOLD} value={Math.min(FREE_SHIPPING_THRESHOLD, subtotal)} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pt-3">
          {!dict ? <Skeleton className="my-4 h-24 w-full" /> : cart.items.length ? cart.items.map((item) => (
            <CartItem key={`${item.id}:${item.priceId}`} item={item} dict={dict.cart} swedish={swedish} />
          )) : <p className="py-12 text-center text-[#5E554D]">{dict.cart.empty}</p>}
        </div>
        {dict && <CartSummary dict={dict.cart} swedish={swedish} subtotal={subtotal} />}
      </SheetContent>
    </Sheet>
  );
}
