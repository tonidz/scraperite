"use client";

import { Button } from "@/components/ui/button";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/components/cart/cart-provider";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { type StripeProduct } from "@/lib/stripe/products";

interface HeroContentProps {
  dict: {
    title: string;
    description: string;
    button: string;
    stats: {
      monthlyTraffic: string;
      happyCustomers: string;
    };
  };
  product?: StripeProduct | null;
}

export function HeroContent({ dict, product }: HeroContentProps) {
  const params = useParams();
  const lang = params.lang as string;
  const cart = useCart();
  const { toast } = useToast();
  const [isAdded, setIsAdded] = useState(false);

  const handleAddToCart = () => {
    if (!product || !product.defaultPrice) {
      console.error("Product or price not available", product);
      return;
    }

    cart.addItem({
      id: product.id.toString(),
      name: product.name,
      description: product.description || "",
      price: product.defaultPrice.unitAmount / 100,
      priceId: product.defaultPrice.id,
      packageLabel: product.defaultPrice.label ?? undefined,
      image: product.images[0] || "/bred.png",
      quantity: 1,
    });

    toast({
      title: lang === "sv" ? "Tillagd i varukorgen" : "Added to cart",
      description: `${product.name} ${lang === "sv" ? "har lagts till i din varukorg." : "has been added to your cart."}`,
    });

    setIsAdded(true);

    // Reset button state after animation
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-12 flex flex-col md:flex-row items-start md:items-center pb-8 md:pb-0">
      {/* Mobile: Content close to hero image, Desktop: Content on left */}
      <div className="w-full md:w-5/12 lg:w-4/12 flex flex-col justify-start md:justify-center space-y-4 sm:space-y-6 pt-8 md:pt-0">
        <div className="p-4 sm:p-6 md:p-0">
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter leading-[0.9] text-black">
            Big
            <br />
            Gripper
          </h1>

          <h2 className="text-xl sm:text-2xl md:text-3xl font-light mt-3 sm:mt-4 tracking-wide text-black/80">
            Bra grepp, bra tryck
          </h2>

          <p className="text-sm sm:text-sm md:text-base mt-4 sm:mt-6 max-w-sm font-medium text-black/70 leading-relaxed">
            {dict.description}
          </p>

          <div className="mt-6 sm:mt-8">
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                className={`
                  relative overflow-hidden rounded-none px-6 sm:px-10 py-5 sm:py-6 text-base sm:text-lg font-bold uppercase tracking-wider transition-all shadow-lg
                  ${
                    isAdded
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700 hover:scale-105"
                  }
                  text-white
                `}
                onClick={handleAddToCart}
                disabled={isAdded}
              >
                <AnimatePresence mode="wait">
                  {isAdded ? (
                    <motion.span
                      key="added"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <Check className="h-5 w-5" />
                      {lang === "sv" ? "Tillagd!" : "Added!"}
                    </motion.span>
                  ) : (
                    <motion.span
                      key="buy"
                      initial={false}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <ShoppingBag className="h-5 w-5" />
                      {lang === "sv" ? "Köp nu" : "Buy now"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Center area kept empty - image displays behind */}
      <div className="flex-1 hidden md:block"></div>
    </div>
  );
}
