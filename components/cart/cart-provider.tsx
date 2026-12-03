"use client";

import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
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

  // Save cart items to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (items.length) localStorage.setItem("cart", JSON.stringify(items));
      else localStorage.removeItem("cart");
    }
  }, [items]);

  const addItem = (item: CartItem) => {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) return;
    setItems((previous) => {
      const match = (line: CartItem) => line.id === item.id && line.priceId === item.priceId;
      if (!previous.some(match)) return [...previous, item];
      return previous.map((line) => match(line) ? { ...item, quantity: line.quantity + item.quantity } : line);
    });
  };

  const removeItem = (id: string, priceId?: string) => {
    setItems((previous) => previous.filter((line) =>
      line.id !== id || (priceId !== undefined && line.priceId !== priceId)
    ));
  };

  const updateQuantity = (id: string, quantity: number, priceId?: string) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;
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
