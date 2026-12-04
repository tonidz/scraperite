import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { bricolage } from "@/lib/fonts";
import type { ValidLocale } from "@/i18n/config";
import styles from "./orders.module.css";

export const orderPortalClassName = `${bricolage.variable} ${styles.portal}`;

export function OrderBrand({ lang, dark = false }: { lang: ValidLocale; dark?: boolean }) {
  return (
    <Link href={localizedPath(lang)} className={styles.brand}>
      <BrandLogo dark={dark} width={dark ? 182 : 165} />
    </Link>
  );
}
