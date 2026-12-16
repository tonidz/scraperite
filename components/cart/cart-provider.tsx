"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { analyticsCurrency, roundMoney, trackAnalyticsEvent, type AnalyticsItem } from "@/lib/analytics";
import type { CheckoutPrice } from "@/lib/stripe/checkout-cart";
import { type CartItem } from "@/types/product";

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: CartItem) => void;
  removeItem: (id: string, priceId?: string) => void;
  updateQuantity: (id: string, quantity: number, priceId?: string) => void;
  updatePrices: (prices: CheckoutPrice[]) => void;
  clearCart: () => void;
  toggleCart: () => void;
  setCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function analyticsItem(item: CartItem, quantity: number, index = 0): AnalyticsItem {
  return {
    item_id: item.id,
    item_name: item.name,
    item_brand: "ScrapeRite",
    ...(item.packageLabel ? { item_variant: item.packageLabel } : {}),
    price: roundMoney(item.price),
    quantity,
    index,
  };
}

function trackCartChange(eventName: "add_to_cart" | "remove_from_cart", item: CartItem, quantity: number) {
  const price = roundMoney(item.price);
  trackAnalyticsEvent(eventName, {
    currency: analyticsCurrency,
    value: roundMoney(price * quantity),
    items: [analyticsItem(item, quantity)],
  });
}

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const savedCart = localStorage.getItem("cart");
        return savedCart ? JSON.parse(savedCart) : [];
      } catch (error) {
        console.error("Failed to parse cart from localStorage:", error);
        return [];
      }
    }
    return [];
  });
  const [isOpen, setIsOpen] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Save cart items to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (items.length) localStorage.setItem("cart", JSON.stringify(items));
      else localStorage.removeItem("cart");
    }
  }, [items]);

  const addItem = (item: CartItem) => {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) return;
    trackCartChange("add_to_cart", item, item.quantity);
    setItems((previous) => {
      const match = (line: CartItem) => line.id === item.id && line.priceId === item.priceId;
      if (!previous.some(match)) return [...previous, item];
      return previous.map((line) => match(line) ? { ...item, quantity: line.quantity + item.quantity } : line);
    });
  };

  const removeItem = (id: string, priceId?: string) => {
    const removed = itemsRef.current.filter((line) =>
      line.id === id && (priceId === undefined || line.priceId === priceId));
    removed.forEach((line) => trackCartChange("remove_from_cart", line, line.quantity));
    setItems((previous) => previous.filter((line) =>
      line.id !== id || (priceId !== undefined && line.priceId !== priceId)
    ));
  };

  const updateQuantity = (id: string, quantity: number, priceId?: string) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;
    const current = itemsRef.current.find((line) =>
      line.id === id && (priceId === undefined || line.priceId === priceId));
    if (current && quantity !== current.quantity) {
      const delta = quantity - current.quantity;
      trackCartChange(delta > 0 ? "add_to_cart" : "remove_from_cart", current, Math.abs(delta));
    }
    setItems((previous) => previous.map((line) =>
      line.id === id && (priceId === undefined || line.priceId === priceId)
        ? { ...line, quantity }
        : line
    ));
  };

  const updatePrices = (prices: CheckoutPrice[]) => {
    setItems((previous) => previous.map((line) => {
      const match = prices.find((price) => price.productId === line.id && price.priceId === line.priceId);
      return match ? { ...line, price: match.amount / 100 } : line;
    }));
  };

  const clearCart = () => {
    setItems([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("cart");
    }
  };

  const toggleCart = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        addItem,
        removeItem,
        updateQuantity,
        updatePrices,
        clearCart,
        toggleCart,
        setCartOpen: setIsOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
