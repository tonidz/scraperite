"use client";

import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { useParams } from "next/navigation";
import { NavLinks } from "./nav-links";
import { NavActions } from "./nav-actions";
import { MobileMenu } from "./mobile-menu";
import CartSheet from "../cart/cart-sheet";

interface NavbarProps {
  dict: {
    collections: string;
    brands: string;
    new: string;
    sales: string;
    demo: string;
  };
}

export function Navbar({ dict }: NavbarProps) {
  const params = useParams();
  const lang = params.lang as "en" | "sv";

  return (
    <header className="sticky top-0 z-50 border-b border-[#ECE4DB] bg-[#FBF8F4]">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center px-4 sm:px-8 max-[720px]:px-3">
        <div className="flex items-center gap-4 max-[720px]:gap-2">
          <MobileMenu dict={dict} />
          <Link href={localizedPath(lang)}>
            <BrandLogo width={176} className="h-auto w-[165px] max-[720px]:w-[clamp(144px,44vw,176px)]" />
          </Link>
        </div>
        <NavLinks />
        <div className="ml-auto flex items-center gap-4">
          <NavActions />
        </div>
        <CartSheet />
      </div>
    </header>
  );
}
