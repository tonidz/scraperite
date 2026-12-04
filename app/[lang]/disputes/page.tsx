import { staticPageMetadata } from "@/lib/storefront-seo";
import { PolicyPage } from "@/components/policy-page";
import { purchaseTerms } from "@/lib/store-terms";
import type { ValidLocale } from "@/i18n/config";

export default async function DisputesPage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  return (
    <PolicyPage topic="disputes" lang={lang} title={sv ? "Tvistlösning" : "Dispute resolution"}
      sections={purchaseTerms(lang).filter((section) => section.topic === "disputes")}>
      <a className="underline underline-offset-4" href="https://www.arn.se/">
        {sv ? "Allmänna reklamationsnämnden (ARN)" : "Sweden’s National Board for Consumer Disputes (ARN)"}
      </a>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/disputes");
