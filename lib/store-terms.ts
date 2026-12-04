import { company, companyAddress } from "./company";
import { formatCurrency, FREE_SHIPPING_THRESHOLD, RESELLER_MINIMUM_SHIPPING_AMOUNT, SHIPPING_OPTIONS } from "./stripe/config";
import type { ValidLocale } from "@/i18n/config";

export type PolicySection = { heading: string; paragraphs: string[] };

const shipping = formatCurrency(SHIPPING_OPTIONS[0].amount / 100);
const freeShipping = formatCurrency(FREE_SHIPPING_THRESHOLD / 100);
const companyShipping = formatCurrency(RESELLER_MINIMUM_SHIPPING_AMOUNT / 100);

type PurchaseSection = PolicySection & {
  topic: "purchase-terms" | "returns" | "complaints" | "disputes";
};

export function purchaseTerms(lang: ValidLocale): PurchaseSection[] {
  return lang === "en" ? [
    { topic: "purchase-terms", heading: "Seller and contact", paragraphs: [
      `ScrapeRite is operated by ${company.name}, company registration number ${company.organizationNumber}, VAT number ${company.vatNumber}, ${companyAddress}, Sweden. You can contact us at ${company.email} or ${company.phone}.`,
    ] },
    { topic: "purchase-terms", heading: "Orders, prices and payment", paragraphs: [
      "Consumer prices are shown in Swedish kronor including VAT. The cart and checkout show shipping and the amount payable. You place the order with an obligation to pay when you confirm payment in Stripe Checkout. We confirm the order by email. You can reach your orders and Stripe receipts using the email address from the purchase.",
    ] },
    { topic: "purchase-terms", heading: "Delivery", paragraphs: [
      `Standard consumer shipping costs ${shipping} below a merchandise subtotal of ${freeShipping}. Standard shipping is free from ${freeShipping}. Checkout shows the destinations, price and estimated delivery time for your order. Contact us if delivery is delayed or an item arrives damaged.`,
    ] },
    { topic: "returns", heading: "Right to withdraw", paragraphs: [
      "As a consumer you can withdraw within 14 days. The period is counted from the day after you receive the goods. When a single order is delivered in several parts, the period is counted from the day after you receive the last part.",
      `Use Withdraw from a purchase on scraperite.se, email ${company.email}, call us or send a clear notice to ${companyAddress}, Sweden. State which order or items you are withdrawing from. You can also use the model withdrawal form below.`,
      "Send the goods back within 14 days of giving notice. Contact us for the return instructions. You pay the direct cost of returning the goods when you exercise the right to withdraw. We can make a deduction for loss in value caused by handling beyond what is necessary to examine the goods if the legal conditions are met.",
    ] },
    { topic: "returns", heading: "Refunds on withdrawal", paragraphs: [
      "If you withdraw from the whole order, we refund what you paid including the cost of our least expensive standard delivery option. We refund without undue delay and within 14 days of receiving your notice. We may wait for the goods or evidence that you sent them, whichever arrives first. We use the original payment method unless you expressly agree to another method, with no refund fee.",
    ] },
    { topic: "complaints", heading: "Problems with an item or delivery", paragraphs: [
      `Report a fault to ${company.email} and tell us what happened. For consumers in Sweden, you can make a complaint about a fault we are responsible for for three years from delivery. A complaint within two months of noticing the fault is always considered to be in time. Depending on the case, your rights may include repair or replacement, a price reduction or cancellation. We cover necessary costs for a justified complaint.`,
    ] },
    { topic: "disputes", heading: "Disputes", paragraphs: [
      "Contact us first so we can try to resolve your complaint. If we cannot agree, you can contact Sweden’s National Board for Consumer Disputes (ARN), Box 174, 101 23 Stockholm, www.arn.se, or take the case to court. These terms preserve your mandatory consumer rights.",
    ] },
    { topic: "purchase-terms", heading: "Business and reseller orders", paragraphs: [
      `The reseller portal displays prices excluding VAT. Business orders are invoiced. Shipping starts at ${companyShipping}. The final charge depends on the shipment and is added to the invoice. The parties’ agreed terms govern business orders. The consumer right to withdraw applies to consumer purchases.`,
    ] },
  ] : [
    { topic: "purchase-terms", heading: "Säljare och kontakt", paragraphs: [
      `ScrapeRite drivs av ${company.name}, organisationsnummer ${company.organizationNumber}, momsregistreringsnummer ${company.vatNumber}, ${companyAddress}. Du når oss på ${company.email} eller ${company.phone}.`,
    ] },
    { topic: "purchase-terms", heading: "Beställning, priser och betalning", paragraphs: [
      "Privatkundspriser visas i svenska kronor inklusive moms. Frakten och beloppet att betala framgår av varukorgen och kassan. Du lägger beställningen med betalningsskyldighet när du bekräftar betalningen i Stripe Checkout. Vi bekräftar beställningen via mejl. Du kan se dina order och hämta kvitton från Stripe med e-postadressen som du använde vid köpet.",
    ] },
    { topic: "purchase-terms", heading: "Frakt och leverans", paragraphs: [
      `Standardfrakten för privatkunder kostar ${shipping} när varuvärdet är under ${freeShipping}. Från ${freeShipping} är standardfrakten gratis. Leveransländer, fraktpris och beräknad leveranstid för din beställning framgår i kassan. Kontakta oss vid försenad leverans eller fraktskada.`,
    ] },
    { topic: "returns", heading: "Ångerrätt och retur", paragraphs: [
      "Som privatkund har du 14 dagar på dig att ångra köpet. Fristen räknas från dagen efter att du tog emot varan. Om en beställning kommer i flera delar räknas fristen från dagen efter att du tog emot den sista delen.",
      `Använd Ångra köp på scraperite.se, kontakta oss på ${company.email} eller ${company.phone}, eller skicka ett tydligt meddelande till ${companyAddress}. Ange vilken beställning eller vilka varor du ångrar. Du kan också använda ångerblanketten nedan.`,
      "Du ska skicka tillbaka varorna inom 14 dagar från att du meddelat oss. Kontakta oss för returinstruktioner. Du betalar den direkta kostnaden för att skicka tillbaka varorna när du använder ångerrätten. Vi får göra avdrag för värdeminskning om du hanterat varan mer än nödvändigt för att undersöka den och lagens övriga förutsättningar är uppfyllda.",
    ] },
    { topic: "returns", heading: "Återbetalning vid ånger", paragraphs: [
      "När hela köpet ångras återbetalar vi det du har betalat inklusive kostnaden för vårt billigaste standardalternativ för leverans. Vi återbetalar utan onödigt dröjsmål och senast 14 dagar från att vi tagit emot meddelandet. Vi får vänta tills vi fått tillbaka varorna eller tills du visat att du skickat dem, beroende på vad som inträffar först. Vi använder samma betalningssätt som vid köpet om du inte uttryckligen godkänner ett annat. Återbetalningen är avgiftsfri.",
    ] },
    { topic: "complaints", heading: "Reklamation", paragraphs: [
      `Mejla ${company.email} om varan har ett fel. Som konsument i Sverige kan du reklamera ett fel som vi ansvarar för i tre år från att du tog emot varan. En reklamation inom två månader efter att du upptäckte felet är alltid i rätt tid. Beroende på omständigheterna kan du ha rätt till reparation, omleverans, prisavdrag eller hävning. Vi står för nödvändiga kostnader vid en befogad reklamation.`,
    ] },
    { topic: "disputes", heading: "Tvistlösning", paragraphs: [
      "Kontakta oss först så att vi får möjlighet att lösa frågan. Om vi inte kommer överens kan du vända dig till Allmänna reklamationsnämnden (ARN), Box 174, 101 23 Stockholm, www.arn.se, eller till domstol. Dina tvingande konsumenträttigheter gäller.",
    ] },
    { topic: "purchase-terms", heading: "Företag och återförsäljare", paragraphs: [
      `I återförsäljarportalen visas priser exklusive moms. Företagsorder betalas mot faktura. Frakten börjar på ${companyShipping}. Slutbeloppet beror på försändelsen och tas upp på fakturan. Företagsköp omfattas av avtalade villkor. Konsumentens ångerrätt gäller vid privatköp.`,
    ] },
  ];
}

export function withdrawalFormText(lang: ValidLocale) {
  const title = lang === "en" ? "Model withdrawal form" : "Standardformulär för ångerrätt";
  const fields = lang === "en"
    ? ["I give notice that I withdraw from my contract for the following goods:", "Ordered on / received on:", "Name:", "Address:", "Date:", "Signature (only if submitted on paper):"]
    : ["Jag meddelar att jag frånträder mitt avtal om köp av följande varor:", "Beställdes den / mottogs den:", "Namn:", "Adress:", "Datum:", "Underskrift (endast vid meddelande på papper):"];
  return [title, "", company.name, companyAddress, company.email, "", ...fields.flatMap((field) => [field, ""])].join("\n");
}
