import Link from "next/link";
import { SHIPPING_OPTIONS } from "@/lib/stripe/config";
import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";

export const metadata = { robots: { index: false, follow: false } };

const ordersUrl = "https://scraperite.example/orders";
const portalUrl = "https://scraperite.example/resellers/portal";
const adminUrl = "https://scraperite.example/admin/orders";
const sample = { reference: "SR10482", items: [{name:"Wide Gripper – Orange",quantity:1,total:20000}], total:20000 + SHIPPING_OPTIONS[0].amount, currency:"SEK" };
const resellerSample = { reference: "SR10481", items: [{name:"SRTW6GPO",quantity:4,total:48000}], total:48000, currency:"SEK" };
const company = "Exempelbutiken AB";
const types: Array<[string, Parameters<typeof buildScraperiteEmail>[0]]> = [
  ["Inloggningslänk", {event:"sign-in",link:"https://scraperite.example/orders/link?token=exempel"}],
  ["Orderbekräftelse", {event:"customer-order",order:sample,customer:"Anna",shipping:SHIPPING_OPTIONS[0].amount,address:["Exempelgatan 1","123 45 Exempelstad"],ordersUrl}],
  ["Ordern är skickad", {event:"order-shipped",reference:sample.reference,trackingNumber:"EXEMPEL1234",trackingUrl:"https://scraperite.example/track/EXEMPEL1234",carrier:"Exempelfrakt",ordersUrl}],
  ["ÅF · Ansökan mottagen", {event:"application-received",company}],
  ["ÅF · Konto godkänt", {event:"reseller-approved",company,level:"standard",portalUrl}],
  ["ÅF · Orderbekräftelse", {event:"reseller-order",order:resellerSample,company,level:"standard",purchaseOrder:"PO-2231",portalUrl}],
  ["Admin · Ny order", {event:"admin-order",order:sample,customer:"Anna",email:"anna@example.test",channel:"B2C",adminUrl}],
  ["Admin · Ny ÅF-ansökan", {event:"admin-application",company,email:"butik@example.test",contact:"Anna Exempel",registrationNumber:"000000-0000",adminUrl:"https://scraperite.example/admin/resellers"}],
  ["Ånger · Mottagningsbevis", {event:"withdrawal-received",reference:"EXAMPLE1",timestamp:"3 december 2026 kl. 20:30 CET",name:"Anna Exempel",order:"#SR10482",items:"Wide Gripper – Orange"}],
  ["Admin · Ångerärende", {event:"admin-withdrawal",reference:"EXAMPLE1",adminUrl:"https://scraperite.example/admin/withdrawals"}],
];

export default async function MailTemplatesPage({ searchParams: routeSearchParams }: {
  searchParams: Promise<{ template?: string }>;
}) {
  const searchParams = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const index = Number(searchParams.template);
  const selected = Number.isInteger(index) && index >= 0 && index < types.length ? index : 0;
  const [label, args] = types[selected];
  const mail = buildScraperiteEmail(args);

  return (
    <section className="min-h-screen bg-[#FBF8F4] px-5 py-10 text-[#1F1B17]">
      <div className="mx-auto max-w-[1096px] space-y-6">
        <h1 className="text-4xl font-extrabold">Mejlmallar</h1>
        <p>Förhandsvisning med exempeldata.</p>
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <nav aria-label="Mejlmallar" className="flex flex-col gap-2">
            {types.map(([title], id) => (
              <Link key={title} href={`?template=${id}`} aria-current={id === selected ? "page" : undefined}
                className={`rounded-lg border border-[#ECE4DB] px-3 py-2 ${id === selected ? "bg-[#FDEBDD] font-bold" : "bg-white"}`}>{title}</Link>
            ))}
          </nav>
          <div className="space-y-3">
            <h2 className="text-xl font-bold">{mail.subject}</h2>
            <iframe title={label} sandbox="" srcDoc={mail.html} className="h-[720px] w-full rounded-xl border border-[#ECE4DB]" />
            <details className="rounded-xl border border-[#ECE4DB] bg-white p-3">
              <summary className="cursor-pointer">Textversion</summary>
              <pre className="mt-3 whitespace-pre-wrap text-sm">{mail.text}</pre>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
