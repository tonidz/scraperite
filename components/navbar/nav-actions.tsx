"use client";

import { localizedPath } from "@/i18n/paths";
import { StorefrontAccountIcon, StorefrontBagIcon } from "./storefront-icons";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/context/auth-context";
import { motion, AnimatePresence } from "framer-motion";

export function NavActions() {
  const cart = useCart();
  const params = useParams();
  const router = useRouter();
  const lang = params.lang as string;
  const cartLabel = lang === "sv" ? "Varukorg" : "Cart";
  const { isAuthenticated, refreshAuth } = useAuth();
  const [isAnimating, setIsAnimating] = useState(false);
  const [prevItemCount, setPrevItemCount] = useState(0);
  const [isMounted, setIsMounted] = useState(false);

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Trigger animation when items are added
  useEffect(() => {
    if (totalItems > prevItemCount) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 600);
      return () => clearTimeout(timer);
    }
    setPrevItemCount(totalItems);
  }, [totalItems, prevItemCount]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(localizedPath(lang));
  };

  return (
    <div className="flex items-center gap-x-4 max-[720px]:gap-x-2">
      <motion.div
        animate={isAnimating ? { scale: [1, 1.3, 1] } : {}}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative"
      >
        <Button
          variant="ghost"
          onClick={() => cart.toggleCart()}
          aria-label={cartLabel}
          className="relative gap-2 rounded-full bg-[#1F1B17] font-semibold text-white hover:bg-[#3B322B] hover:text-white max-[720px]:size-11 max-[720px]:bg-white max-[720px]:px-0 max-[720px]:text-[#1F1B17] max-[720px]:hover:text-[#1F1B17]"
        >
          <StorefrontBagIcon className="h-4 w-4 max-[720px]:size-6" />
          <span className="max-[720px]:hidden">{cartLabel}</span>
        </Button>

        <AnimatePresence>
          {isMounted && totalItems > 0 && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute -top-1 -right-1 bg-[var(--button-orange)] text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1"
            >
              <motion.span
                key={totalItems}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
              >
                {totalItems}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ripple effect when item is added */}
        <AnimatePresence>
          {isAnimating && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0.8 }}
              animate={{ scale: 2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="absolute inset-0 bg-[#F26B1D] rounded-full pointer-events-none"
            />
          )}
        </AnimatePresence>
      </motion.div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full border border-[#ECE4DB] bg-white max-[720px]:size-11"
            aria-label={lang === "sv" ? "Konto och order" : "Account and orders"}
          >
            <StorefrontAccountIcon className="h-4 w-4 max-[720px]:size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => router.push(localizedPath(lang, "/orders"))}>
            {lang === "sv" ? "Mina order" : "My orders"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push(localizedPath(lang, "/resellers/login"))}>
            {lang === "sv" ? "Återförsäljarkonto" : "Reseller account"}
          </DropdownMenuItem>
          {isMounted && isAuthenticated && (
            <>
              <DropdownMenuItem onClick={() => router.push(localizedPath(lang, "/welcome"))}>
                {lang === "sv" ? "Välkommen" : "Welcome"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(localizedPath(lang, "/posts"))}>
                {lang === "sv" ? "Inlägg" : "Posts"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSignOut}>
                {lang === "sv" ? "Logga ut" : "Sign out"}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
