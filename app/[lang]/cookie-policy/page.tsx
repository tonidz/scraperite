import { staticPageMetadata } from "@/lib/storefront-seo";
import { PolicyPage } from "@/components/policy-page";
import { FooterCookieButton } from "@/components/footer/footer-cookie-button";
import type { ValidLocale } from "@/i18n/config";

export default async function CookiePolicy({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  const sv = lang === "sv";
  const sections = sv ? [
    { heading: "Nödvändig lagring", paragraphs: [
      "cart sparar varor och antal i din webbläsare tills du tömmer varukorgen eller rensar lagringen. cookie-consent sparar dina integritetsval i upp till 180 dagar.",
      "scraperite_order_link används för att bekräfta en inloggningslänk och gäller i högst fem minuter. scraperite_guest_orders håller dig inloggad i Mina order och återförsäljarportalen i upp till en timme. scraperite_withdrawal_receipt ger åtkomst till mottagningsbeviset i 15 minuter. Vid kontoinloggning använder Supabase sessionskakor med namn som börjar på sb- för att hantera inloggning och förnyelse av sessionen. De tas bort vid utloggning.",
    ] },
    { heading: "Frivillig lagring för statistik", paragraphs: [
      "När vi har Google Analytics aktiverat och du väljer statistik kan Google Analytics sätta förstapartskakor, till exempel _ga och _ga_ följt av ett id. De skiljer besök åt och används för att mäta hur publika butikssidor används. På ScrapeRite ställs kakornas lagringstid in till högst 180 dagar.",
    ] },
    { heading: "Frivilliga externa videor", paragraphs: [
      "När du tillåter externa videor kan din webbläsare ansluta till YouTube eller Vimeo för att spela upp filmer. Leverantören tar då emot tekniska uppgifter, till exempel IP-adress och webbläsarinformation, och kan använda kakor eller lokal lagring för uppspelning. Videotjänsten bestämmer lagringstid för sin egen lagring.",
    ] },
    { heading: "Ändra dina val", paragraphs: [
      "Du kan återkalla eller ändra dina val när som helst via Cookie-inställningar. Du kan också rensa kakor och lokal lagring i webbläsaren. När du går vidare till betalning på Stripes webbplats kan Stripe använda egen lagring för att genomföra betalningen.",
    ] },
  ] : [
    { heading: "Essential storage", paragraphs: [
      "cart stores products and quantities in your browser until you empty the cart or clear its storage. cookie-consent stores your privacy selections for up to 180 days.",
      "scraperite_order_link verifies a sign-in link for up to five minutes. scraperite_guest_orders keeps you signed in to My orders and the reseller portal for up to one hour. scraperite_withdrawal_receipt provides access to proof of receipt for 15 minutes. Accounts signed in through Supabase use session cookies starting with sb- to manage sign-in and renewal. Sign-out removes those cookies.",
    ] },
    { heading: "Optional analytics", paragraphs: [
      "Where we have Google Analytics enabled and you opt into analytics, it may set first-party cookies such as _ga and _ga_ followed by an ID. These distinguish visits and help us understand how public storefront pages are used. ScrapeRite sets a maximum lifetime of 180 days for these cookies.",
    ] },
    { heading: "Optional external video", paragraphs: [
      "When you allow external video, your browser can connect to YouTube or Vimeo to play videos. The provider then receives technical information such as your IP address and browser information, and can use cookies or local storage for playback. The video provider sets the retention of its own storage.",
    ] },
    { heading: "Changing your choices", paragraphs: [
      "You can change or withdraw your choices at any time in Cookie settings. Your browser can also delete cookies and local storage. When you continue to Stripe’s website, Stripe may use its own storage to process payments.",
    ] },
  ];
  return (
    <PolicyPage topic="cookie-policy" lang={lang} title={sv ? "Cookiepolicy" : "Cookie policy"} sections={sections}>
      <div className="flex flex-wrap gap-4 underline underline-offset-4">
        <FooterCookieButton label={sv ? "Cookie-inställningar" : "Cookie settings"} />
        <a href="https://policies.google.com/technologies/cookies">{sv ? "Så använder Google kakor" : "How Google uses cookies"}</a>
      </div>
    </PolicyPage>
  );
}

export const generateMetadata = staticPageMetadata("/cookie-policy");
