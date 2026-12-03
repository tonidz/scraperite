"use client";

import { localizedPath } from "@/i18n/paths";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { useParams } from "next/navigation";
import { LanguageSwitcher } from "../language-switcher";

interface MobileMenuProps {
  dict: {
    collections: string;
    brands: string;
    new: string;
    sales: string;
    demo: string;
  };
}

export function MobileMenu({ dict }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const params = useParams();
  const lang = params.lang as "en" | "sv";

  const links = [
    { href: localizedPath(lang, "/collections"), label: lang === "sv" ? "Produkter" : "Products" },
    {
      href: localizedPath(lang, "/blade-guide"),
      label: lang === "sv" ? "Bladguide" : "Blade Guide",
    },
    {
      href: localizedPath(lang, "/use-cases"),
      label: lang === "sv" ? "Användningsfall" : "Use Cases",
    },
    { href: localizedPath(lang, "/demo"), label: dict.demo },
    { href: localizedPath(lang, "/resellers"), label: lang === "sv" ? "Återförsäljare" : "Resellers" },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="min-[961px]:hidden max-[720px]:size-11">
          <Menu className="h-6 w-6 max-[720px]:size-7" />
          <span className="sr-only">{lang === "sv" ? "Meny" : "Menu"}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] overflow-y-auto sm:w-[400px]">
        <SheetHeader>
          <SheetTitle>
            <BrandLogo width={140} />
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col space-y-4 mt-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="py-2 text-2xl font-semibold transition-colors hover:text-gray-900"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="pt-4 border-t">
          <LanguageSwitcher />
        </div>
      </SheetContent>
    </Sheet>
  );
}
