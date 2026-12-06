"use client";

import { ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { localePrefix, localizedPath } from "@/i18n/paths";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "../language-switcher";

export function NavLinks() {
  const { lang } = useParams<{ lang: string }>();
  const sv = lang === "sv";
  const base = localePrefix(lang);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const topics = sv ? [
    ["hem", "Hem & hushåll"],
    ["bil", "Bil & fordon"],
    ["bat", "Båt & marin"],
    ["industri", "Industri & proffs"],
  ] : [
    ["hem", "Home & household"],
    ["bil", "Cars & vehicles"],
    ["bat", "Boats & marine"],
    ["industri", "Industry & professionals"],
  ];
  const navLink = "rounded-xl px-3 py-2 text-sm font-semibold hover:bg-[#FDEBDD]";
  const panelLink = "rounded-lg px-2 py-1.5 hover:bg-[#FDEBDD]";

  return (
    <nav aria-label={sv ? "Huvudmeny" : "Main menu"} className="mx-5 hidden flex-1 items-center justify-end gap-1 min-[961px]:flex">
      <div ref={menu} onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <button ref={toggle} type="button" className={`${navLink} flex items-center gap-1.5 ${open ? "bg-[#FDEBDD]" : ""}`}
          aria-expanded={open} aria-controls="storefront-product-menu"
          onClick={() => setOpen((previous) => !previous)}>
          {sv ? "Produkter" : "Products"} <ChevronDown size={16} aria-hidden="true" />
        </button>
        <div id="storefront-product-menu" hidden={!open}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-64px)] overflow-y-auto border-y border-[#ECE4DB] bg-white shadow-lg">
          <div className="mx-auto grid max-w-[1160px] grid-cols-3 gap-8 px-8 py-8 text-[#1F1B17]">
            <section className="flex flex-col gap-2">
              <h2 className="mb-1 text-sm font-bold text-[#983A09]">{sv ? "Sortiment" : "Catalog"}</h2>
              <Link className={panelLink} href={localizedPath(lang, "/collections")} onClick={() => setOpen(false)}>{sv ? "Alla produkter" : "All products"}</Link>
              <Link className={panelLink} href={`${base}/blade-guide`} onClick={() => setOpen(false)}>{sv ? "Bladguide" : "Blade guide"}</Link>
              <Link className={panelLink} href={`${base}/demo`} onClick={() => setOpen(false)}>{sv ? "Demonstration" : "Demonstration"}</Link>
            </section>
            <section className="flex flex-col gap-2">
              <h2 className="mb-1 text-sm font-bold text-[#983A09]">{sv ? "Hitta efter yta" : "Find by surface"}</h2>
              {topics.map(([topic, label]) => (
                <Link key={topic} className={panelLink} href={`${base}/use-cases?topic=${topic}#omraden`}
                  onClick={() => setOpen(false)}>{label}</Link>
              ))}
            </section>
            <form action={localizedPath(lang, "/collections")} method="get" className="grid content-start gap-3 rounded-2xl bg-[#FBF8F4] p-5">
              <label htmlFor="menu-product-search" className="font-bold">{sv ? "Sök i sortimentet" : "Search the catalog"}</label>
              <input id="menu-product-search" name="q" maxLength={100} type="search" className="min-w-0 rounded-full border border-[#D9CFC4] bg-white px-4 py-2"
                placeholder={sv ? "Produkt eller artikelnummer" : "Product or article number"} />
              <button type="submit" className="flex w-fit items-center gap-2 rounded-full brand-button px-4 py-2 font-semibold">
                <Search size={16} aria-hidden="true" />{sv ? "Sök" : "Search"}
              </button>
            </form>
          </div>
        </div>
      </div>
      <Link href={`${base}/use-cases`} className={navLink}>{sv ? "Användning" : "Uses"}</Link>
      <Link href={`${base}/resellers`} className={navLink}>{sv ? "Återförsäljare" : "Resellers"}</Link>
      <Link href={`${localizedPath(lang)}#om`} className={navLink}>{sv ? "Om ScrapeRite" : "About ScrapeRite"}</Link>
      <LanguageSwitcher />
    </nav>
  );
}
