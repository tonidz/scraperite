import { localizedPath } from "@/i18n/paths";
import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { company } from "@/lib/company";
import { makeGuestToken } from "@/lib/guest-orders";
import { readWithdrawalReceipt } from "@/lib/withdrawals";
import type { ValidLocale } from "@/i18n/config";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "en" ? "Withdraw from a purchase | ScrapeRite" : "Ångra köp | Skraparätt",
    robots: { index: false, follow: false },
  };
}
export const dynamic = "force-dynamic";

export default async function WithdrawalPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ received?: string; error?: string }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  const sv = lang === "sv";
  const receipt = searchParams.received === "1" ? await readWithdrawalReceipt() : null;
  const fields = "mt-1 block w-full rounded-lg border border-[#D5C9BE] bg-white p-2.5";
  return (
    <PolicyPage title={sv ? "Ångra köp" : "Withdraw from a purchase"} sections={[]}
      summary={sv ? "Meddela oss att du ångrar hela eller delar av ditt privatköp. Du får ett mottagningsbevis direkt när vi tagit emot meddelandet."
        : "Tell us you are withdrawing from all or part of your consumer purchase. You receive proof when we have received your notice."}>
      {receipt && <section role="status" className="space-y-3 rounded-xl border border-[#ECE4DB] bg-white p-5">
        <h2 className="text-xl font-bold">{sv ? "Vi har tagit emot ditt meddelande" : "We have received your notice"}</h2>
        <p>{sv ? "Ärende" : "Reference"} #{receipt.id.slice(0, 8).toUpperCase()}</p>
        <a className="font-semibold underline" href={localizedPath(lang, "/withdrawal/receipt")}>
          {sv ? "Ladda ner mottagningsbevis" : "Download proof of receipt"}
        </a>
        {receipt.proof_method === "email" && <p>{receipt.customer_notified_at
          ? (sv ? "Vi har också skickat mottagningsbeviset till din e-post." : "We have also emailed your proof of receipt.")
          : (sv ? "E-postutskicket är ännu inte bekräftat. Spara gärna beviset med länken ovan."
            : "Email delivery is still pending. You can save the proof using the link above.")}</p>}
      </section>}
      {searchParams.error && <p role="alert" className="rounded-xl bg-[#FDEBDD] p-4">
        {searchParams.error === "input"
          ? (sv ? "Kontrollera att alla obligatoriska uppgifter är ifyllda." : "Check that you have filled in all required information.")
          : (sv ? `Formuläret är tillfälligt otillgängligt. Du kan meddela oss på ${company.email}.`
            : `The form is temporarily unavailable. You can send your notice to ${company.email}.`)}
      </p>}
      {!receipt && <form method="post" action={localizedPath(lang, "/withdrawal/receipt")} className="grid gap-4 rounded-2xl border border-[#ECE4DB] bg-white p-5">
        <input type="hidden" name="request" value={makeGuestToken()} />
        <label>{sv ? "Namn" : "Name"}<input name="name" autoComplete="name" maxLength={160} required className={fields} /></label>
        <label>{sv ? "Ordernummer eller annan uppgift om köpet" : "Order number or other purchase details"}
          <input name="order" maxLength={220} required className={fields} />
        </label>
        <label>{sv ? "Varor som du vill ångra" : "Items you are withdrawing from"}
          <textarea name="items" defaultValue={sv ? "Hela beställningen" : "The entire order"} maxLength={1600} rows={3} required className={fields} />
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-1 font-semibold">{sv ? "Hur vill du få ditt mottagningsbevis?" : "How would you like to receive proof?"}</legend>
          <label><input type="radio" name="method" value="download" defaultChecked /> {sv ? "Ladda ner direkt" : "Download now"}</label>
          <label><input type="radio" name="method" value="email" /> {sv ? "Via e-post" : "By email"}</label>
        </fieldset>
        <label>{sv ? "E-postadress, om du vill få beviset via e-post" : "Email address, if you want proof by email"}
          <input name="email" type="email" autoComplete="email" maxLength={254} className={fields} />
        </label>
        <button className="justify-self-start rounded-full brand-button px-5 py-3 font-semibold" type="submit">
          {sv ? "Bekräfta att du ångrar köpet" : "Confirm withdrawal from your purchase"}
        </button>
      </form>}
      <nav className="flex flex-wrap gap-4 underline underline-offset-4">
        <Link href={localizedPath(lang, "/purchase-terms")}>{sv ? "Läs om ångerrätten" : "Read about your right to withdraw"}</Link>
        <Link href={localizedPath(lang, "/privacy-policy")}>{sv ? "Integritetspolicy" : "Privacy policy"}</Link>
        <a href={`mailto:${company.email}`}>{company.email}</a>
      </nav>
    </PolicyPage>
  );
}
