import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { purchaseTerms, withdrawalFormText } from "@/lib/store-terms";
import type { ValidLocale } from "@/i18n/config";

export default async function ReturnsPage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const form = `data:text/plain;charset=utf-8,${encodeURIComponent(withdrawalFormText(lang))}`;
  return (
    <PolicyPage topic="returns" lang={lang} title={sv ? "Ångerrätt & retur" : "Withdrawal & returns"}
      sections={purchaseTerms(lang).filter((section) => section.topic === "returns")}>
      <nav className="flex flex-wrap items-center gap-4">
        <Link href={localizedPath(lang, "/withdrawal")} className="rounded-full bg-[#F26B1D] px-5 py-2.5 font-bold">
          {sv ? "Ångra köp" : "Withdraw from a purchase"}
        </Link>
        <a className="underline underline-offset-4" href={form} download={sv ? "angerblankett-scraperite.txt" : "withdrawal-form-scraperite.txt"}>
          {sv ? "Ladda ner ångerblankett" : "Download the withdrawal form"}
        </a>
      </nav>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/returns");
