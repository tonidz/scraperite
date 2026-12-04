import { staticPageMetadata } from "@/lib/storefront-seo";
import { PolicyPage } from "@/components/policy-page";
import { company } from "@/lib/company";
import { purchaseTerms } from "@/lib/store-terms";
import type { ValidLocale } from "@/i18n/config";

export default async function ComplaintsPage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  return (
    <PolicyPage topic="complaints" lang={lang} title={sv ? "Reklamation" : "Complaints"}
      sections={purchaseTerms(lang).filter((section) => section.topic === "complaints")}>
      <a className="underline underline-offset-4" href={`mailto:${company.email}`}>
        {sv ? "Kontakta kundservice" : "Contact customer service"}
      </a>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/complaints");
