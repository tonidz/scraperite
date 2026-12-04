import { StorefrontAccountIcon } from "@/components/navbar/storefront-icons";
import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requestOrderLink } from "../orders/actions";
import { applyForReseller } from "./actions";
import { getResellerSession } from "@/lib/resellers";
import { bricolage } from "@/lib/fonts";

const fields = [
  ["company_name", "Företagsnamn", "Company name", "text", true],
  ["registration_number", "Organisationsnummer", "Company registration number", "text", true],
  ["contact_name", "Kontaktperson", "Contact name", "text", true],
  ["phone", "Telefon", "Phone number", "tel", true],
  ["business_type", "Typ av verksamhet", "Business type", "text", true],
  ["website", "Webbplats", "Website", "url", false],
  ["shipping_address", "Leveransadress", "Delivery address", "text", true],
] as const;

export default async function ResellerApplication({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const { lang } = await routeParams;
  const { state } = await routeSearchParams;
  const sv = lang === "sv";
  const session = await getResellerSession();
  if (session?.account?.status === "approved") redirect(localizedPath(lang, "/resellers/portal"));

  return (
    <section className={`${bricolage.variable} min-h-screen bg-[#FBF8F4] text-[#1F1B17]`}>
      <header className="bg-[#1F1B17] px-5 py-16 text-[#FBF8F4] sm:py-24">
        <div className="mx-auto max-w-[1096px]">
          <h1 className="max-w-[18ch] text-5xl font-extrabold [font-family:var(--font-bricolage)] sm:text-6xl">
            {sv ? "Sälj ScrapeRite i din butik." : "Sell ScrapeRite in your store."}
          </h1>
          <p className="mt-5 max-w-lg text-lg">{sv ? "Ansök med dina företagsuppgifter. När vi godkänt ansökan kan du logga in och se dina katalogpriser." :
            "Apply with your company details. After approval, sign in to see your catalog prices."}</p>
        </div>
      </header>
      <div className="mx-auto max-w-[1096px] px-5 py-14">
        {session?.account ? <div className="rounded-2xl border border-[#ECE4DB] bg-white p-6">
          <h2 className="text-2xl font-bold">{sv ? "Din ansökan" : "Your application"}</h2>
          <p className="mt-3">{session.account.status === "rejected" ?
            (sv ? "Vi har granskat och avslagit ansökan." : "We reviewed and declined your application.") :
            (sv ? "Vi har tagit emot ansökan och återkommer via e-post." : "We’ve received your application and will get back to you by email.")}</p>
        </div> : (
          <>
            <h2 className="text-3xl font-extrabold">{sv ? "Ansök om återförsäljarkonto" : "Apply for a reseller account"}</h2>
            {state === "sent" && <p role="status" className="mt-4 rounded-xl bg-[#FDEBDD] p-4">{sv
              ? "Öppna länken i mejlet för att fortsätta. Den gäller i fem minuter." : "Open the link in your email to continue. It expires in five minutes."}</p>}
            {state && state !== "sent" && <p role="alert" className="mt-4 rounded-xl bg-[#FDEBDD] p-4">{sv
              ? "Kontrollera uppgifterna eller begär en ny inloggningslänk och försök igen." : "Check the form or request a new sign-in link and try again."}</p>}
            {session ? (
              <form className="mt-6 grid gap-5 rounded-2xl border border-[#ECE4DB] bg-white p-6 sm:grid-cols-2" action={applyForReseller.bind(null, lang)}>
                <p className="sm:col-span-2">{sv ? "Verifierad e-post" : "Verified email"} <strong>{session.email}</strong></p>
                {fields.map(([name, label, english, type, required]) => (
                  <label key={name}>{sv ? label : english}
                    <input className="mt-1 w-full rounded-lg border border-[#D9CFC4] p-3" name={name} type={type} required={required} maxLength={260} />
                  </label>
                ))}
                <label className="sm:col-span-2">{sv ? "Berätta kort om er" : "Tell us about your business"}
                  <textarea className="mt-1 w-full rounded-lg border border-[#D9CFC4] p-3" name="message" rows={3} maxLength={1800}/>
                </label>
                <label className="sm:col-span-2"><input type="checkbox" name="privacy" required /> {sv ? "Jag har läst" : "I have read"} <Link className="underline" href={localizedPath(lang, "/privacy-policy")}>{sv ? "integritetspolicyn" : "the privacy policy"}</Link></label>
                <button className="w-fit rounded-full bg-[#F26B1D] px-6 py-3 font-bold">{sv ? "Skicka ansökan" : "Send application"}</button>
              </form>
            ) : (
              <form className="mt-6 grid max-w-md gap-4 rounded-2xl border border-[#ECE4DB] bg-white p-6" action={requestOrderLink.bind(null, lang)}>
                <p>{sv ? "Verifiera företagets e-postadress för att ansöka eller logga in." : "Verify your company email to apply or sign in."}</p>
                <input type="hidden" name="destination" value="resellers" />
                <label>{sv ? "E-postadress" : "Email address"}
                  <input className="mt-1 w-full rounded-lg border border-[#D9CFC4] p-3" name="email" type="email" required autoComplete="email" maxLength={254} />
                </label>
                <button className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F26B1D] px-6 py-3 font-bold">
                  <StorefrontAccountIcon className="size-4 shrink-0" />
                  {sv ? "Skicka inloggningslänk" : "Send sign-in link"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export const generateMetadata = staticPageMetadata("/resellers");
