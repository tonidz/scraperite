"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Mail, RotateCcw, Stamp, Settings, ShoppingCart, Store, Tag, Users } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { localizedPath, splitLocalePath } from "@/i18n/paths";
import styles from "./admin.module.css";

const sections = [
  ["", "Översikt", LayoutDashboard], ["/orders", "Order", ShoppingCart],
  ["/resellers", "Återförsäljare", Store], ["/pricing", "Produkter & priser", Tag],
  ["/brands", "Varumärken", Stamp], ["/customers", "Kunder", Users], ["/withdrawals", "Ångerärenden", RotateCcw],
  ["/emails", "Mejlmallar", Mail], ["/settings", "Inställningar", Settings],
] as const;

export function AdminNav({ lang }: { lang: string }) {
  const { path } = splitLocalePath(usePathname());
  return <aside className={styles.sidebar}>
    <Link href={localizedPath(lang, "/admin")} className={styles.brand}>
      <BrandLogo dark width={149} />
      <span>Back office</span>
    </Link>
    <nav className={styles.nav} aria-label="Adminmeny">
      {sections.map(([suffix, label, Icon]) => {
        const route = "/admin" + suffix;
        return <Link key={route} href={localizedPath(lang, route)} aria-current={path === route ? "page" : suffix && path.startsWith(route + "/") ? "location" : undefined}>
          <Icon size={20} aria-hidden="true" /><span>{label}</span>
        </Link>;
      })}
    </nav>
    <div className={styles.identity}>
      <span aria-hidden="true">A</span>
      <div><strong>Admin</strong><small>Verras AB</small></div>
    </div>
  </aside>;
}

export function PrintOrder() {
  return <button type="button" className={styles.pill} onClick={() => window.print()}>Skriv ut följesedel</button>;
}
