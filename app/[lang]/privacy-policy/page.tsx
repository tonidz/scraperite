import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { company, companyAddress } from "@/lib/company";
import type { ValidLocale } from "@/i18n/config";

export default async function PrivacyPolicy({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const sections = sv ? [
    { heading: "Personuppgiftsansvarig", paragraphs: [`${company.name}, organisationsnummer ${company.organizationNumber}, ${companyAddress}, är personuppgiftsansvarig för ScrapeRite. Du når oss på ${company.email}.`] },
    { heading: "Varför vi använder dina uppgifter", paragraphs: [
      "Beställning och leverans. Vi behandlar namn, kontakt- och leveransuppgifter, köpta varor, orderhistorik, betalningsreferenser och leveransstatus för att fullgöra köpeavtalet. Uppgifter kommer från dig och från betalnings- och leveranstjänsterna. Stripe hanterar kortuppgifterna i kassan. Vi får order- och betalningsinformation från Stripe.",
      "Mina order och inloggning. Vi använder din e-post för att verifiera att du har tillgång till adressen och visa rätt order. Vi använder tillfälliga inloggningslänkar och sessionsuppgifter för att skydda åtkomsten. Behandlingen behövs för att tillhandahålla den tjänst du begär och för vårt berättigade intresse av att hålla den säker.",
      "Företag och återförsäljare. Vi använder företagsuppgifter, kontaktperson, e-post, telefon, leveransadress, eventuella meddelanden, prisavtal och order för att hantera ansökningar och affärsrelationer. Om du företräder ett företag grundas behandlingen på vårt berättigade intresse av att kommunicera, leverera och fakturera. Uppgifter kan lämnas av dig eller företaget du företräder.",
      "Support, ånger och reklamation. Vi använder kontaktuppgifter, meddelanden, orderreferenser och underlag för att hjälpa dig, hantera returer och reklamationer och uppfylla våra konsumenträttsliga skyldigheter. Vi använder även uppgifterna för vårt berättigade intresse av att dokumentera och hantera eventuella tvister.",
      "Bokföring och säkerhet. Vi sparar de order- och betalningsuppgifter som lagen kräver för bokföring. Vi hanterar tekniska loggar där det är nödvändigt för vårt berättigade intresse av att förhindra missbruk och felsöka.",
      "Statistik och externa videor. Om du väljer det används Google Analytics för besöksstatistik eller YouTube och Vimeo för inbäddade filmer. Den rättsliga grunden här är ditt samtycke, som du kan ändra när som helst via Cookie-inställningar.",
    ] },
    { heading: "Vilka som får del av uppgifterna", paragraphs: [
      "Netlify används för webbdrift, Supabase för databas och inloggning, Stripe för betalning, Emailit för transaktionsmejl och fraktbolag för leverans. Vi delar även nödvändiga uppgifter med redovisningsleverantörer och behöriga myndigheter när det behövs. Stripe kan vara självständigt personuppgiftsansvarig för vissa delar av betalningstjänsten. Google tar emot uppgifter när du godkänner statistik eller spelar en YouTube-film efter samtycke. Vid uppspelning av en Vimeo-film tar Vimeo emot motsvarande tekniska uppgifter.",
      "Vissa leverantörer kan behandla uppgifter utanför EU/EES. Vid en sådan överföring använder vi en laglig överföringsgrund, till exempel ett beslut om adekvat skyddsnivå eller EU-kommissionens standardavtalsklausuler med kompletterande skydd vid behov. Kontakta oss för information om vilka skydd som gäller för en viss överföring.",
    ] },
    { heading: "Hur länge vi sparar uppgifter", paragraphs: [
      "Vi sparar uppgifter för beställningar, support och återförsäljaransökningar så länge de behövs för att hantera ordern, ärendet eller affärsrelationen samt för att bedöma eller försvara eventuella krav. Bokföringsunderlag sparas till och med det sjunde året efter utgången av det kalenderår då räkenskapsåret avslutades. Sessionskakan för Mina order gäller i en timme och inloggningslänken är giltig i fem minuter. Den tillfälliga kakan för ett ångermeddelande ger åtkomst till mottagningsbeviset i 15 minuter.",
    ] },
    { heading: "Dina rättigheter", paragraphs: [
      `Du kan begära tillgång, rättelse, radering eller begränsning, invända när vi behandlar uppgifter med stöd av berättigat intresse och begära dataportabilitet när den rätten gäller. Återkallat samtycke påverkar framtida behandling. Kontakta ${company.email} för att använda dina rättigheter. Du kan också lämna klagomål till Integritetsskyddsmyndigheten (IMY).`,
      "Uppgifter som är nödvändiga för att ta emot, betala eller leverera en beställning behöver lämnas för att vi ska kunna hantera köpet. Integritetsvalen för statistik och externa videor är frivilliga.",
    ] },
  ] : [
    { heading: "Data controller", paragraphs: [`${company.name}, company number ${company.organizationNumber}, ${companyAddress}, Sweden, is the controller for ScrapeRite. Contact us at ${company.email}.`] },
    { heading: "Why we use your data", paragraphs: [
      "Orders and delivery. We process your name, contact and delivery details, products ordered, order history, payment references and delivery status to fulfil our contract. We obtain this information from you and from payment and delivery providers. Stripe handles card details in checkout. We receive order and payment information from Stripe.",
      "Order access and sign-in. We use your email address to verify access to it and show the corresponding orders. Temporary sign-in links and session information protect access. Processing is necessary to provide the service you request and for our legitimate interest in securing it.",
      "Business and reseller customers. We use company information, contact names, email, phone, delivery address, messages, agreed prices and orders to manage applications and business relationships. Where you represent a company, this is based on our legitimate interest in communication, fulfilment and invoicing. The information can come from you or the company you represent.",
      "Support, withdrawals and complaints. We process contact information, messages, order references and related records to help you, handle returns and complaints, and comply with consumer law. We also have a legitimate interest in keeping records and resolving disputes.",
      "Accounting and security. We retain the payment and order information required by accounting law. Where necessary, we process technical logs for our legitimate interest in preventing misuse and diagnosing issues.",
      "Statistics and external video. If you opt in, Google Analytics is used for visitor statistics or YouTube and Vimeo for embedded video. Processing is based on your consent, which you can change at any time in Cookie settings.",
    ] },
    { heading: "Recipients and transfers", paragraphs: [
      "We use Netlify for hosting, Supabase for data and authentication, Stripe for payments, Emailit for transactional emails, and carriers for delivery. We may also share necessary information with accounting providers and authorised authorities. Stripe can act as a separate controller for parts of its payment services. Google receives data when you enable analytics or play a YouTube video after consenting. Vimeo processes technical information when you play a Vimeo video.",
      "Some providers may process information outside the EU/EEA. Where data is transferred, we use a lawful transfer mechanism, such as an adequacy decision or European Commission standard contractual clauses and supplementary safeguards where needed. Contact us for details about the safeguards for a specific transfer.",
    ] },
    { heading: "Retention", paragraphs: [
      "We keep order, support and reseller application information for as long as needed for the purchase, case or relationship and to assess or defend any claims. Accounting records are retained through the seventh year after the end of the calendar year in which the financial year ended. The My orders session cookie lasts one hour and the sign-in link is valid for five minutes. A temporary withdrawal cookie provides access to the receipt for 15 minutes.",
    ] },
    { heading: "Your rights", paragraphs: [
      `You can request access, correction, erasure or restriction, object to processing based on legitimate interests, and request portability where applicable. You can withdraw consent for future processing. To exercise your rights, contact ${company.email}. You can also lodge a complaint with the Swedish Authority for Privacy Protection (IMY).`,
      "We need the details required to accept, pay for and deliver your order to process your purchase. Statistics and external videos are optional.",
    ] },
  ];
  return (
    <PolicyPage topic="privacy-policy" lang={lang} title={sv ? "Integritetspolicy" : "Privacy policy"} sections={sections}>
      <nav className="flex flex-wrap gap-4 underline underline-offset-4">
        <a href={`mailto:${company.email}`}>{company.email}</a>
        <Link href={localizedPath(lang, "/cookie-policy")}>{sv ? "Cookiepolicy" : "Cookie policy"}</Link>
        <a href="https://www.imy.se/">{sv ? "Integritetsskyddsmyndigheten" : "Swedish Authority for Privacy Protection"}</a>
      </nav>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/privacy-policy");
