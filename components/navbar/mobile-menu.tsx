"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronRight, ClipboardList, Compass, Instagram, Menu, Play, ScanLine, Store, X, Youtube } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { ValidLocale } from "@/i18n/config";
import { localizedPath } from "@/i18n/paths";
import { socialLinks } from "@/lib/company";
import { bricolage } from "@/lib/fonts";
import { StorefrontAccountIcon } from "./storefront-icons";

export type MobileMenuProduct = {
  id: string;
  name: string;
  image?: string;
  price: string;
};

const navigation = [
  ["/blade-guide", "Bladguide", "Blade guide", ScanLine],
  ["/use-cases", "Användningsfall", "Use cases", Compass],
  ["/demo", "Demo", "Demo", Play],
  ["/resellers", "Återförsäljare", "Resellers", Store],
] as const;

export function MobileMenu({ lang, products }: { lang: ValidLocale; products: MobileMenuProduct[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const sv = lang === "sv";
  const accountLink = "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#ECE4DB] px-2 text-sm font-semibold hover:bg-[#FBF8F4]";
  const socialLink = "grid size-11 shrink-0 place-items-center rounded-full border border-[#ECE4DB] hover:bg-[#FBF8F4]";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="min-[961px]:hidden max-[720px]:size-11">
          <Menu className="h-6 w-6 max-[720px]:size-7" aria-hidden="true" />
          <span className="sr-only">{sv ? "Meny" : "Menu"}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" showCloseButton={false} aria-describedby={undefined}
        overlayClassName="bg-[#1F1B17]/45"
        className={`${bricolage.variable} flex h-[100dvh] w-[min(340px,calc(100vw_-_12px))] flex-col gap-0 overflow-y-auto overscroll-contain rounded-r-[28px] border-0 bg-white p-0 text-[#1F1B17]`}>
        <SheetTitle className="sr-only">{sv ? "Mobilmeny" : "Mobile menu"}</SheetTitle>
        <div className="flex items-center justify-between gap-2 pb-2.5 pl-[22px] pr-4 pt-[18px]">
          <Link href={localizedPath(lang)} onClick={close} aria-label={sv ? "ScrapeRite – till startsidan" : "ScrapeRite home"}>
            <BrandLogo width={140} className="h-auto" />
          </Link>
          <SheetClose aria-label={sv ? "Stäng menyn" : "Close menu"}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F6F3EF] hover:bg-[#ECE4DB]">
            <X size={20} aria-hidden="true" />
          </SheetClose>
        </div>

        <div className="flex gap-2 px-[22px] pb-1.5 pt-2.5">
          <Link href={localizedPath(lang, "/orders#order-email")} onClick={close} className={accountLink}>
            <StorefrontAccountIcon className="size-5 shrink-0" /> {sv ? "Logga in" : "Sign in"}
          </Link>
          <Link href={localizedPath(lang, "/orders")} onClick={close} className={accountLink}>
            <ClipboardList size={18} className="shrink-0" aria-hidden="true" /> {sv ? "Mina order" : "My orders"}
          </Link>
        </div>

        <nav aria-label={sv ? "Butiksmeny" : "Shop menu"} className="px-3 pt-2">
          <details className="group">
            <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between rounded-2xl px-2.5 hover:bg-[#FBF8F4] [&::-webkit-details-marker]:hidden">
              <span className="grid gap-0.5">
                <span className="[font-family:var(--font-bricolage)] text-[26px] font-extrabold leading-tight tracking-tight">{sv ? "Produkter" : "Products"}</span>
                <svg className="h-1 w-[76px]" viewBox="0 0 76 4" aria-hidden="true">
                  <path d="M2 3Q36 .5 74 1.5" fill="none" stroke="#F26B1D" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="grid size-9 place-items-center rounded-full group-open:bg-[#FDEBDD]">
                <ChevronDown size={20} className="transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </span>
            </summary>
            <div className="grid gap-2 px-2.5 pb-3 pt-1">
              {products.map((product) => (
                <Link key={product.id} href={localizedPath(lang, `/products/${product.id}`)} onClick={close}
                  className="flex min-w-0 items-center gap-3 rounded-[14px] border border-[#ECE4DB] bg-[#FBF8F4] p-2 hover:bg-[#FDEBDD]">
                  {product.image && (
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-white">
                      <Image src={product.image} alt="" fill sizes="48px" className="object-contain p-1" />
                    </span>
                  )}
                  <span className="grid min-w-0 gap-0.5">
                    <strong className="text-sm leading-tight">{product.name}</strong>
                    <span className="text-sm text-[#5E554D]">{product.price}</span>
                  </span>
                  <ChevronRight className="ml-auto shrink-0" size={16} aria-hidden="true" />
                </Link>
              ))}
              <Link href={localizedPath(lang, "/collections")} onClick={close}
                className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1F1B17] px-3 text-center text-sm font-semibold text-white">
                {sv ? "Se hela sortimentet" : "See all products"} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </details>
          {navigation.map(([path, label, english, Icon]) => (
            <Link key={path} href={localizedPath(lang, path)} onClick={close}
              className="flex min-h-[60px] items-center gap-3.5 rounded-2xl border-t border-[#F4EFE9] px-2.5 hover:bg-[#FBF8F4]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FDEBDD] text-[#983A09]"><Icon size={20} aria-hidden="true" /></span>
              <span className="[font-family:var(--font-bricolage)] text-[22px] font-bold leading-tight tracking-tight">{sv ? label : english}</span>
              <ChevronRight className="ml-auto shrink-0 text-[#5E554D]" size={18} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <Link href={localizedPath(lang, "/resellers#ansok")} onClick={close}
          className="brand-button mx-[22px] mt-3.5 flex items-center justify-between gap-3 rounded-[20px] p-[18px]">
          <span className="grid gap-0.5">
            <strong className="[font-family:var(--font-bricolage)] text-xl leading-tight">{sv ? "Bli återförsäljare" : "Become a reseller"}</strong>
            <span className="text-[13px] leading-snug">{sv ? "Katalogpriser för butiker och verkstäder" : "Trade prices for shops and workshops"}</span>
          </span>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1F1B17]"><ArrowRight size={20} aria-hidden="true" /></span>
        </Link>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-[22px] pb-[max(24px,env(safe-area-inset-bottom))] pt-5">
          <LanguageSwitcher compact onNavigate={close} />
          <div className="flex gap-1.5">
            <a href={socialLinks.instagram} className={socialLink} aria-label="Instagram"><Instagram size={18} aria-hidden="true" /></a>
            <a href={socialLinks.youtube} className={socialLink} aria-label="YouTube"><Youtube size={20} aria-hidden="true" /></a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
