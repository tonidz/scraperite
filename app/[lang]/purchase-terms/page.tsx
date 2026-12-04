import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { purchaseTerms, withdrawalFormText } from "@/lib/store-terms";
import type { ValidLocale } from "@/i18n/config";

export default async function PurchaseTerms({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const form = `data:text/plain;charset=utf-8,${encodeURIComponent(withdrawalFormText(lang))}`;
  return (
    <PolicyPage topic="purchase-terms" lang={lang} title={sv ? "Köpvillkor" : "Terms of sale"} sections={purchaseTerms(lang).filter((section) => section.topic === "purchase-terms")}>
      <nav className="flex flex-wrap gap-4 underline underline-offset-4">
        <Link href={localizedPath(lang, "/returns")}>{sv ? "Ångerrätt & retur" : "Withdrawal & returns"}</Link>
        <a href={form} download={sv ? "angerblankett-scraperite.txt" : "withdrawal-form-scraperite.txt"}>
          {sv ? "Ladda ner ångerblankett" : "Download the withdrawal form"}
        </a>
        <a href="https://www.arn.se/">{sv ? "Allmänna reklamationsnämnden" : "National Board for Consumer Disputes"}</a>
      </nav>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/purchase-terms");
