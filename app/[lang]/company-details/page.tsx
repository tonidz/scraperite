import { staticPageMetadata } from "@/lib/storefront-seo";
import { PolicyPage } from "@/components/policy-page";
import { company, companyAddress } from "@/lib/company";
import type { ValidLocale } from "@/i18n/config";

export default async function CompanyDetailsPage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const details = [
    { heading: sv ? "Företag" : "Company", paragraphs: [company.name] },
    { heading: sv ? "Organisationsnummer" : "Company registration number", paragraphs: [company.organizationNumber] },
    { heading: sv ? "Momsregistreringsnummer" : "VAT number", paragraphs: [company.vatNumber] },
    { heading: sv ? "Postadress" : "Postal address", paragraphs: [`${companyAddress}${sv ? "" : ", Sweden"}`] },
  ];
  return (
    <PolicyPage topic="company-details" lang={lang} title={sv ? "Företagsuppgifter" : "Company details"} sections={details}>
      <address className="flex flex-wrap gap-5 not-italic underline underline-offset-4">
        <a href={`mailto:${company.email}`}>{company.email}</a>
        <a href={company.phoneLink}>{company.phone}</a>
      </address>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/company-details");
