import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { company } from "@/lib/company";
import type { ValidLocale } from "@/i18n/config";

export default async function UseTerms({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const sections = sv ? [
    { heading: "Webbplatsen", paragraphs: [`ScrapeRite drivs av ${company.name}. Här kan du läsa om produkter, handla, se dina order och ansöka om återförsäljaråtkomst.`] },
    { heading: "Konto och återförsäljarportal", paragraphs: ["Ange riktiga uppgifter och håll dina personliga inloggningslänkar för dig själv. Företagsportalen är för godkända återförsäljare. Använd företagets åtkomst inom ditt uppdrag. Kontakta oss om du tror att någon annan kommit åt ditt konto."] },
    { heading: "Innehåll och användning", paragraphs: ["Du får använda produktguider och annan information för att bedöma och använda våra produkter. För kommersiell återanvändning av texter, bilder eller varumärken behövs tillstånd från rättighetshavaren. Använd webbplatsen lagligt och respektera andras rättigheter."] },
    { heading: "Produktguider och externa länkar", paragraphs: ["Följ produktens instruktioner och prova på en mindre synlig yta om materialet är känsligt. Länkar till andra webbplatser omfattas av deras villkor. Köpvillkoren gäller för beställningar och dina lagstadgade rättigheter gäller vid konsumentköp."] },
  ] : [
    { heading: "The website", paragraphs: [`ScrapeRite is operated by ${company.name}. You can browse products, shop, view your orders and apply for reseller access here.`] },
    { heading: "Accounts and the reseller portal", paragraphs: ["Provide accurate information and keep your sign-in links to yourself. The portal is for approved resellers. Use company access within the scope of your role. Contact us if you suspect someone else has accessed your account."] },
    { heading: "Content and use", paragraphs: ["You may use product guides and other information to assess and use our products. Commercial reuse of text, images or trademarks requires permission from the rights holder. Use the website lawfully and respect the rights of others."] },
    { heading: "Product guides and external links", paragraphs: ["Follow the product instructions and test on an inconspicuous spot on delicate surfaces. Other sites are governed by their own terms. Our terms of sale cover orders and your statutory rights apply to consumer purchases."] },
  ];
  return (
    <PolicyPage topic="use-terms" lang={lang} title={sv ? "Användarvillkor" : "Website terms of use"} sections={sections}>
      <nav className="flex flex-wrap gap-4 underline underline-offset-4">
        <Link href={localizedPath(lang, "/purchase-terms")}>{sv ? "Köpvillkor" : "Terms of sale"}</Link>
        <Link href={localizedPath(lang, "/privacy-policy")}>{sv ? "Integritetspolicy" : "Privacy policy"}</Link>
      </nav>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/use-terms");
