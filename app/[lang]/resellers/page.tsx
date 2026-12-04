import Link from "next/link";
import { ArrowDown, ClipboardList, Layers3, PackageCheck, Tag } from "lucide-react";
import { StorefrontAccountIcon } from "@/components/navbar/storefront-icons";
import { localizedPath } from "@/i18n/paths";
import { bricolage } from "@/lib/fonts";
import { getResellerSession } from "@/lib/resellers";
import { staticPageMetadata } from "@/lib/storefront-seo";
import { applyForReseller } from "./actions";

const businessTypes = [
  ["Järnhandel / bygg", "Hardware / construction"],
  ["Biltillbehör / verkstad", "Automotive / workshop"],
  ["Färg & tapet", "Paint & decorating"],
  ["Webbutik", "Online shop"],
  ["Grossist", "Wholesaler"],
  ["Annat", "Other"],
] as const;

const benefits = [
  [Tag, "Katalogpriser", "Trade pricing", "Din prisnivå syns direkt i portalen efter godkännande.", "See your price tier in the portal after approval."],
  [PackageCheck, "Beställ när du vill", "Order anytime", "Fyll i antal och lägg order direkt i portalen.", "Enter quantities and place orders directly in the portal."],
  [ClipboardList, "Orderhistorik", "Order history", "Se dina beställningar på ett ställe.", "See your orders in one place."],
  [Layers3, "Produkter för din butik", "Products for your shop", "Plastblad och skrapor för flera användningsområden.", "Plastic blades and scrapers for a range of uses."],
] as const;

const fieldClass = "block h-14 w-full rounded-[14px] border border-[#D9CFC4] bg-white px-4";
const labelClass = "grid min-w-0 gap-2 font-semibold";

export default async function ResellerApplication({ params, searchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const [{ lang }, { state }, session] = await Promise.all([params, searchParams, getResellerSession()]);
  const sv = lang === "sv";
  const login = localizedPath(lang, "/resellers/login");
  const account = session?.account;
  const sent = state === "sent";
  const notice = state === "expired"
    ? (sv ? "Bekräftelselänken har gått ut. Fyll i formuläret igen." : "The confirmation link expired. Please fill in the form again.")
    : state === "wait"
      ? (sv ? "Vänta en stund innan du begär en ny länk och kontrollera om du redan har fått ett mejl." : "Wait a moment before requesting a new link and check whether you already received an email.")
      : state === "email" || state === "input"
        ? (sv ? "Kontrollera uppgifterna i formuläret och försök igen." : "Check the details in the form and try again.")
        : state === "unavailable"
          ? (sv ? "Det gick inte att slutföra ansökan. Försök igen om en stund." : "We couldn’t complete the application. Please try again in a moment.")
          : null;

  const steps = sv
    ? ["Skicka ansökan", "Vi granskar och sätter din prisnivå", "Logga in och beställ"]
    : ["Send your application", "We review it and set your price tier", "Sign in and order"];

  return (
    <section className={`${bricolage.variable} bg-[#FBF8F4] text-[#1F1B17]`}>
      <header className="bg-[#F26B1D]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-end justify-between gap-8 px-5 py-14 sm:px-8 sm:py-24">
          <div className="grid min-w-0 flex-[1_1_560px] gap-5">
            <p className="text-sm font-bold uppercase tracking-widest">{sv ? "För butiker, verkstäder & grossister" : "For shops, workshops & wholesalers"}</p>
            <h1 className="max-w-[16ch] text-balance text-[clamp(2.5rem,6vw,6rem)] font-extrabold leading-[.95] tracking-[-.035em] [font-family:var(--font-bricolage)]">
              {sv ? "En liten produkt som säljer sig själv vid kassan." : "A small product that sells itself at the till."}
            </h1>
            <p className="max-w-[46ch] text-lg leading-relaxed sm:text-xl">{sv
              ? "Bli återförsäljare av ScrapeRite. Ansök en gång – sedan loggar du in med e-post, ser dina katalogpriser och beställer när lagret behöver fyllas på."
              : "Become a ScrapeRite reseller. Apply once, then sign in with your email to see trade prices and order whenever you need to restock."}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#ansok" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1F1B17] px-6 font-bold text-white">
              {sv ? "Ansök nu" : "Apply now"} <ArrowDown size={18} aria-hidden="true" />
            </a>
            <Link href={login} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#1F1B17] px-6 font-bold">
              <StorefrontAccountIcon className="size-5 shrink-0 rounded-full bg-white p-0.5" />
              {sv ? "Logga in som återförsäljare" : "Reseller sign-in"}
            </Link>
          </div>
        </div>
      </header>

      <ul className="mx-auto grid max-w-[1160px] gap-3 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        {benefits.map(([Icon, title, englishTitle, description, englishDescription]) => <li key={title} className="grid content-start gap-2 rounded-[20px] border border-[#ECE4DB] bg-white p-5">
          <Icon aria-hidden="true" className="text-[#B0470D]" size={23} />
          <strong className="text-xl [font-family:var(--font-bricolage)]">{sv ? title : englishTitle}</strong>
          <span className="text-sm leading-relaxed text-[#5E554D]">{sv ? description : englishDescription}</span>
        </li>)}
      </ul>

      <section id="ansok" className="mx-auto flex max-w-[1160px] scroll-mt-24 flex-wrap items-start gap-8 px-5 pb-20 pt-8 sm:px-8 lg:gap-14">
        <div className="grid flex-[1_1_260px] gap-5">
          <h2 className="text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-none tracking-tight [font-family:var(--font-bricolage)]">
            {sv ? "Ansök om återförsäljarkonto" : "Apply for a reseller account"}
          </h2>
          <p>{sv
            ? "När vi har godkänt din ansökan loggar du in med samma e-postadress."
            : "Once we’ve approved your application, sign in with the same email address."}</p>
          <ol className="grid gap-3">
            {steps.map((step, index) => <li key={step} className="flex items-center gap-3 font-semibold">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#FDEBDD]">{index + 1}</span>{step}
            </li>)}
          </ol>
        </div>
        <div className="min-w-0 flex-[2_1_540px]">
          {notice && <p role="alert" className="mb-4 rounded-xl bg-[#FDEBDD] p-4">{notice}</p>}
          {account || sent ? (
            <div className="rounded-[32px] border border-[#ECE4DB] bg-white p-6 sm:p-8">
              <h3 className="text-xl font-bold">
                {sent && !account ? (sv ? "Kolla din inkorg" : "Check your inbox") : (sv ? "Din ansökan" : "Your application")}
              </h3>
              <p className="mt-3">{account?.status === "approved"
                ? (sv ? "Ditt ÅF-konto är godkänt." : "Your reseller account is approved.")
                : account?.status === "rejected"
                  ? (sv ? "Vi har granskat och avslagit din ansökan." : "We reviewed and declined your application.")
                  : account
                    ? (sv ? "Vi har tagit emot din ansökan och återkommer via e-post." : "We received your application and will get back to you by email.")
                    : (sv ? "Öppna länken i mejlet inom fem minuter för att bekräfta e-postadressen och skicka ansökan." : "Open the email link within five minutes to confirm your email and submit the application.")}</p>
              {account?.status === "approved" && <Link className="mt-4 inline-block underline" href={login}>{sv ? "Gå till återförsäljarportalen" : "Go to the reseller portal"}</Link>}
              {sent && !account && <Link className="mt-4 inline-block underline" href={localizedPath(lang, "/resellers#ansok")}>{sv ? "Fyll i ansökan igen" : "Fill in the application again"}</Link>}
            </div>
          ) : (
            <form className="grid gap-x-5 gap-y-[22px] rounded-[32px] border border-[#ECE4DB] bg-white p-6 sm:grid-cols-2 sm:p-8 lg:p-10" action={applyForReseller.bind(null, lang)}>
              <label className={labelClass}>{sv ? "Företagsnamn" : "Company name"}<input name="company_name" autoComplete="organization" required maxLength={260} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "Organisationsnummer" : "Company registration number"}<input name="registration_number" placeholder="XXXXXX-XXXX" required maxLength={260} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "Kontaktperson" : "Contact person"}<input name="contact_name" autoComplete="name" required maxLength={260} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "E-post (används för inloggning)" : "Email (used to sign in)"}<input name="email" type="email" autoComplete="email" defaultValue={session?.email} required maxLength={254} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "Telefon" : "Phone"}<input name="phone" type="tel" autoComplete="tel" required maxLength={260} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "Typ av verksamhet" : "Business type"}
                <select name="business_type" required defaultValue="" className={fieldClass}>
                  <option value="" disabled>{sv ? "Välj verksamhetstyp" : "Select business type"}</option>
                  {businessTypes.map(([label, english]) => <option key={label} value={label}>{sv ? label : english}</option>)}
                </select>
              </label>
              <label className={labelClass}>{sv ? "Webbplats (valfritt)" : "Website (optional)"}<input name="website" type="url" autoComplete="url" placeholder="https://" maxLength={260} className={fieldClass} /></label>
              <label className={labelClass}>{sv ? "Leveransadress" : "Delivery address"}<input name="shipping_address" autoComplete="shipping street-address" required maxLength={260} className={fieldClass} /></label>
              <label className={`${labelClass} sm:col-span-2`}>{sv ? "Berätta kort om er (valfritt)" : "Tell us about your business (optional)"}
                <textarea className="w-full rounded-[14px] border border-[#D9CFC4] px-4 py-3" name="message" rows={3} maxLength={1800} />
              </label>
              <label className="flex items-start gap-3 sm:col-span-2">
                <input type="checkbox" name="privacy" required className="mt-0.5 size-[22px] shrink-0 accent-[#F26B1D]" />
                <span>{sv ? "Jag har läst" : "I have read"} <Link className="underline" href={localizedPath(lang, "/use-terms")}>{sv ? "användarvillkoren" : "the terms of use"}</Link> {sv ? "och" : "and"} <Link className="underline" href={localizedPath(lang, "/privacy-policy")}>{sv ? "integritetspolicyn" : "the privacy policy"}</Link>.</span>
              </label>
              <button type="submit" className="min-h-12 w-fit rounded-full bg-[#1F1B17] px-6 font-bold text-white sm:col-span-2">
                {sv ? "Skicka ansökan" : "Send application"}
              </button>
            </form>
          )}
        </div>
      </section>
    </section>
  );
}

export const generateMetadata = staticPageMetadata("/resellers");
