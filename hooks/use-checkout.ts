"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { analyticsCurrency, roundMoney, trackAnalyticsEvent } from "@/lib/analytics";
import { useToast } from "./use-toast";
import { useParams } from "next/navigation";

export function useCheckout() {
  const [isLoading, setIsLoading] = useState(false);
  const cart = useCart();
  const { toast } = useToast();
  const params = useParams();
  const lang = params.lang as string;

  const checkout = async () => {
    try {
      setIsLoading(true);

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.items.map(({ id, priceId, quantity, price }) => ({
            id, priceId, quantity, expectedUnitAmount: Math.round(price * 100),
          })),
          lang,
        }),
      });

      const { url, error, prices, code } = await response.json();
      if (response.status === 409 && Array.isArray(prices)) {
        cart.updatePrices(prices);
        toast({
          title: lang === "en" ? "Prices updated" : "Priserna har uppdaterats",
          description: lang === "en" ? "Review the new total and go to checkout again." : "Kontrollera den nya summan och gå sedan till kassan igen.",
        });
        return;
      }
      if (response.status === 409 && code === "stock") {
        toast({
          variant: "destructive",
          title: lang === "en" ? "Stock has changed" : "Lagersaldot har ändrats",
          description: lang === "en"
            ? "One or more items are unavailable in the requested quantity. Adjust your cart and try again."
            : "En eller flera artiklar finns inte i det antal du valt. Justera varukorgen och försök igen.",
        });
        return;
      }
      if (!response.ok || typeof url !== "string" || new URL(url).protocol !== "https:") {
        throw new Error(typeof error === "string" ? error : "Checkout could not start");
      }
      let left = false;
      const go = () => {
        if (left) return;
        left = true;
        window.location.assign(url);
      };
      const tracked = trackAnalyticsEvent("begin_checkout", {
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
        transport_type: "beacon",
        event_callback: go,
      });
      if (!tracked) go();
      else window.setTimeout(go, 500);
    } catch (error) {
      console.error("Checkout error:", error);
      toast({
        variant: "destructive",
        title: lang === "en" ? "Checkout could not start" : "Kassan kunde inte öppnas",
        description: lang === "en" ? "Check your cart and try again." : "Kontrollera varukorgen och försök igen.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    checkout,
    isLoading,
  };
}
