# scraperite

## Testa Mina order lokalt

Installera paket med `npm ci`. Starta Supabase med `npx supabase start` när Docker körs. För en ny lokal databas läses exempelordrarna från `supabase/seed.sql` vid start. De kan också köras en gång mot en redan startad lokal databas med `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/seed.sql`.

Lägg följande i `.env.local` och använd nycklarna från den lokala Supabase-instansen och från Stripe i testläge.

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
SCRAPERITE_LOCAL_SMTP=true
```

1. Kör `npm run dev` och öppna [Mina order](http://localhost:3000/orders).
2. Beställ en länk för `kund@example.test` och öppna [testinkorgen](http://127.0.0.1:54324).
3. Följ länken och bekräfta inloggningen. Testkunden har två order. `annan-kund@example.test` har en egen order.
4. Testa ett Stripe-kvitto med en order från ett genomfört köp i Stripe-testläget. Exempelordrarna i seed-filen har fiktiva betalningsreferenser.

`SCRAPERITE_LOCAL_SMTP` skickar via den lokala testinkorgen när både Next.js och Supabase körs lokalt. Funktionen kräver Next.js utvecklingsläge.

## ScrapeRites automatiska mejl

Backoffice visar mejlmallarna med exempeldata på `/admin/emails`. Skarpa transaktionsmejl använder befintlig `EMAILIT_API_KEY` och den verifierade avsändaradressen i `EMAILIT_FROM_EMAIL`. `ORDER_NOTIFICATION_EMAIL` används för interna aviseringar.

Vid lokala klicktester stannar utskicken i Supabases testinkorg om `SCRAPERITE_LOCAL_SMTP=true` är aktiverat.

## Förpackningar och frakt

I **Produkter & priser** på `/admin/pricing` skapar och redigerar en administratör produkter, förpackningar, ordinarie priser och kampanjpriser. Supabase lagrar katalogen. Stripe Checkout får produktnamn och aktuellt pris från webbshoppen när en kund går till kassan. Befintliga Stripe Payment Links har sina egna prisinställningar.

Migration `0012_scraperite_initial_catalog.sql` lägger in butikens fyra produkter med originalbilder i en tom katalog. Företagens grundpriser är ordinarie butikspris exkl. moms med 15 % rabatt från 30 förpackningar på samma orderrad. Sätt minsta antal till ett för ett kundavtal som gäller från första enheten. Kundens produktavtal gäller före katalogavtalet för den produkten. När kunden når en mängdgräns gäller den högsta av rabatterna. Portalen visar priset per förpackning och servern kontrollerar beloppet när ordern tas emot.

Privatkunders frakt är 69 kr upp till 999,99 kr i varuvärde och fri från 1 000 kr. Varukorgen och Stripe räknar frakten på aktuella varupriser. Företagsfrakt börjar på 69 kr och läggs på fakturan utifrån försändelsens storlek.

## Lager

Produktlistan visar lagersaldo, reserverat antal och hur många säljförpackningar som kan säljas. Båda kundkanalerna använder samma saldo per produkt. Migrationen för lager sätter 50 säljförpackningar per befintlig produkt. Ett tomt lagersaldo stänger av lagerstyrningen för produkten och noll stoppar köp.

Företagsordrar räknas av när ordern tas emot. Stripe-kassan reserverar varorna i cirka 31 minuter och räknar av dem när betalningen är klar. Lägg till `checkout.session.expired` på den befintliga Stripe-webhooken `/api/webhooks/stripe` så att utgångna kassor släpper reservationerna. Vid returer korrigeras saldot i produktlistan när varan kan säljas igen.

## Inställningar för innehåll och SEO

Svenska ligger på domänens rot och engelska under `/en`. Tidigare svenska adresser under `/sv` omdirigeras permanent till motsvarande svenska adress med sökparametrarna kvar.

Personal loggar in med e-postlänk via `/staff-login`. Migration `0016_scraperite_staff_sign_in.sql` krävs. Länkarna skickas genom samma mejltjänst som ordermejlen och gäller i fem minuter. Kontot måste ha en verifierad adress och rollen `admin` eller `super_admin` i Supabase Auth.

Efter migration `0014_scraperite_site_settings.sql` finns **Inställningar** på `/admin/settings`. Där kan en administratör ladda upp eller länka logotyper och hero-bilden. Hero-texten och sidornas SEO och Open Graph kan redigeras på svenska och engelska. Produktkortleken har upp till fyra platser och fyller tomma platser med produkter som kan säljas i webbshoppen.

Svenska och engelska publika sidor och produkter har egna kanoniska adresser på `https://skraparatt.se`. Sätt `NEXT_PUBLIC_SITE_URL=https://skraparatt.se` i produktion. `scraperite.se` och www-varianterna omdirigeras permanent dit. `/robots.txt` publicerar länken till `/sitemap.xml` på den kanoniska domänen. Produktsidorna publicerar strukturerade produktdata med aktuellt pris och lagertillgänglighet. Backoffice, order- och kassasidor och förhandsvisningar har `noindex`. Verifiera webbplatskartan och produktsidorna med Google Search Console efter publicering.

Översikten på `/admin` visar de senaste 14 kalenderdagarnas ordervärde och uppgifter som väntar på handläggning. Betalda privatorder i SEK redovisas inklusive moms och frakt. Företagens ordervärde redovisas exklusive moms och frakt. På `/admin/customers` kan personal söka bland privatkunder från orderhistoriken och bland godkända återförsäljare.


## Företagsuppgifter och villkor

Bolagsuppgifterna för Verras AB finns i `lib/company.ts`. Köpvillkor, användarvillkor, integritets- och cookiepolicy länkas från footern. Köpvillkoren och ångerblanketten medföljer också privatkundens orderbekräftelse.

Ångerfunktionen finns på `/withdrawal` och `/en/withdrawal`. Mottagningsbevis går att ladda ner direkt efter att formuläret har skickats in. Den som väljer e-post får också ett transaktionsmejl. Handläggning och omförsök för uteblivna mejl finns i backoffice på `/admin/withdrawals`. Kör Supabase-migrationen för ångerärenden före klicktest.
