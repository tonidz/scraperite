"use client";

import { Truck, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/components/cart/cart-provider";
import { analyticsCurrency, analyticsReadyEvent, roundMoney, trackAnalyticsEvent } from "@/lib/analytics";
import { FREE_SHIPPING_THRESHOLD, formatCurrency, SHIPPING_OPTIONS } from "@/lib/stripe/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { bricolage } from "@/lib/fonts";
import { StorefrontBagIcon } from "@/components/navbar/storefront-icons";
import type { Dictionary, ValidLocale } from "@/i18n/config";
import { CartItem } from "./cart-item";
import { CartSummary } from "./cart-summary";

export default function CartSheet() {
  const cart = useCart();
  const { lang } = useParams();
  const swedish = lang !== "en";
  const [dict, setDict] = useState<Dictionary | null>(null);
  const viewedCart = useRef(false);

  useEffect(() => {
    if (!cart.isOpen) {
      viewedCart.current = false;
      return;
    }
    const send = () => {
      if (viewedCart.current || !cart.items.length) return;
      const sent = trackAnalyticsEvent("view_cart", {
        currency: analyticsCurrency,
        value: roundMoney(cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)),
        items: cart.items.map((item, index) => ({
          item_id: item.id,
          item_name: item.name,
          item_brand: "ScrapeRite",
          ...(item.packageLabel ? { item_variant: item.packageLabel } : {}),
          price: roundMoney(item.price),
          quantity: item.quantity,
          index,
        })),
      });
      if (sent) viewedCart.current = true;
    };
    send();
    window.addEventListener(analyticsReadyEvent, send);
    return () => window.removeEventListener(analyticsReadyEvent, send);
  }, [cart.isOpen, cart.items]);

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
  const { min, max } = SHIPPING_OPTIONS[0].estimatedDays;

  return (
    <Sheet open={cart.isOpen} onOpenChange={cart.setCartOpen}>
      <SheetContent aria-describedby={undefined} showCloseButton={false}
        className={`${bricolage.variable} z-[70] flex h-[100dvh] w-full max-w-[460px] flex-col gap-0 bg-white p-0 text-[#1F1B17] sm:max-w-[460px]`}>
        <SheetHeader className="flex shrink-0 flex-row items-center justify-between space-y-0 border-b border-[#ECE4DB] px-4 py-4 text-left sm:px-6 sm:py-[22px]">
          <SheetTitle className="flex items-center gap-3 font-[family-name:var(--font-bricolage)] text-[28px] font-extrabold tracking-tight">
            {dict?.cart.title ?? (swedish ? "Varukorg" : "Cart")}
            <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1F1B17] pl-2.5 pr-3 text-white" aria-hidden="true">
              <StorefrontBagIcon className="size-5 shrink-0" />
              <span className="rounded-full bg-[var(--button-orange)] px-2 py-px font-sans text-[13px] font-bold leading-4 tracking-normal">{count}</span>
            </span>
            <span className="sr-only">{count} {swedish ? (count === 1 ? "vara" : "varor") : (count === 1 ? "item" : "items")}</span>
          </SheetTitle>
          <SheetClose aria-label={swedish ? "Stäng varukorgen" : "Close cart"}
            className="grid size-12 shrink-0 place-items-center rounded-full border border-[#ECE4DB] bg-white hover:bg-[#FBF8F4]">
            <X size={20} aria-hidden="true" />
          </SheetClose>
        </SheetHeader>
        <div className="grid shrink-0 gap-2 bg-[#FBF8F4] px-4 py-4 text-[15px] sm:px-6">
          <p>{remaining === 0 ? (swedish ? "Din order har fri frakt" : "Your order ships free") :
            swedish ? <>Du har <strong>{formatCurrency(remaining / 100)}</strong> kvar till fri frakt</> :
              <><strong>{formatCurrency(remaining / 100)}</strong> to free shipping</>}</p>
          <progress aria-label={caption} className="h-2 w-full overflow-hidden rounded-full bg-[#ECE4DB] accent-[#F26B1D] [&::-webkit-progress-bar]:bg-[#ECE4DB] [&::-webkit-progress-value]:bg-[#F26B1D]"
            max={FREE_SHIPPING_THRESHOLD} value={Math.min(FREE_SHIPPING_THRESHOLD, subtotal)} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {!dict ? <Skeleton className="my-4 h-24 w-full" /> : cart.items.length ? cart.items.map((item) => (
            <CartItem key={`${item.id}:${item.priceId}`} item={item} dict={dict.cart} swedish={swedish} />
          )) : <p className="py-12 text-center text-[#5E554D]">{dict.cart.empty}</p>}
          {cart.items.length > 0 && <p className="flex items-center gap-2.5 px-1.5 py-1 text-sm text-[#4A423B]">
            <Truck size={18} className="shrink-0 text-[#B8470E]" aria-hidden="true" />
            {swedish ? `Skickas inom ${min}–${max} arbetsdagar` : `Ships in ${min}–${max} business days`}
          </p>}
        </div>
        {dict && <CartSummary dict={dict.cart} swedish={swedish} subtotal={subtotal} />}
      </SheetContent>
    </Sheet>
  );
}
