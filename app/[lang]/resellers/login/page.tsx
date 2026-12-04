import Link from "next/link";
import { redirect } from "next/navigation";
import { StorefrontAccountIcon } from "@/components/navbar/storefront-icons";
import { localizedPath } from "@/i18n/paths";
import { bricolage } from "@/lib/fonts";
import { getResellerSession } from "@/lib/resellers";
import { requestOrderLink, signOutOfOrders } from "../../orders/actions";

export const metadata = { robots: { index: false, follow: false } };

export default async function ResellerLogin({ params, searchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const [{ lang }, { state }, session] = await Promise.all([params, searchParams, getResellerSession()]);
  const sv = lang === "sv";
  const account = session?.account;
  if (account?.status === "approved") redirect(localizedPath(lang, "/resellers/portal"));
  const notice = state === "sent" ? (sv
    ? "Om adressen är kopplad till ett ÅF-konto får du en inloggningslänk. Den gäller i fem minuter."
    : "If the address belongs to a reseller account, you’ll receive a sign-in link that expires in five minutes.")
    : state === "email" ? (sv ? "Ange en giltig e-postadress." : "Enter a valid email address.")
    : state === "expired" ? (sv ? "Länken har gått ut. Begär en ny nedan." : "The link expired. Request a new one below.")
    : state ? (sv ? "Det gick inte att slutföra inloggningen. Försök igen." : "We couldn’t complete sign-in. Please try again.")
    : null;

  return (
    <section className={`${bricolage.variable} mx-auto max-w-xl px-5 py-12 text-[#1F1B17] sm:py-20`}>
      <h1 className="text-[clamp(2rem,4vw,3rem)] font-extrabold leading-tight [font-family:var(--font-bricolage)]">
        {sv ? "Logga in som återförsäljare" : "Reseller sign-in"}
      </h1>
      {notice && <p role="status" className="mt-4 rounded-xl bg-[#FDEBDD] p-4">{notice}</p>}
      {account ? (
        <div className="mt-6 grid gap-4 rounded-3xl border border-[#ECE4DB] p-6">
          <h2 className="text-xl font-bold">{sv ? "Din ansökan" : "Your application"}</h2>
          <p>{account.status === "rejected"
            ? (sv ? "Vi har granskat och avslagit din ansökan." : "We reviewed and declined your application.")
            : (sv ? "Vi har tagit emot din ansökan och återkommer via e-post." : "We received your application and will get back to you by email.")}</p>
          <form action={signOutOfOrders.bind(null, lang, "resellers")}>
            <button type="submit" className="underline">{sv ? "Logga ut" : "Sign out"}</button>
          </form>
        </div>
      ) : (
        <>
          <form className="mt-6 grid gap-5 rounded-3xl border border-[#ECE4DB] p-6 sm:p-8" action={requestOrderLink.bind(null, lang)}>
            <p>{sv ? "Ange e-postadressen som hör till ditt ÅF-konto så mejlar vi en inloggningslänk." : "Enter the email address linked to your reseller account and we’ll send you a sign-in link."}</p>
            <input type="hidden" name="destination" value="resellers" />
            <label>{sv ? "E-postadress" : "Email address"}
              <input className="mt-1 h-14 w-full rounded-[14px] border border-[#D9CFC4] px-4" name="email"
                type="email" required autoComplete="email" maxLength={254} />
            </label>
            <button className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F1B17] px-6 py-3.5 font-bold text-white">
              <StorefrontAccountIcon className="size-4 shrink-0" />
              {sv ? "Skicka inloggningslänk" : "Send sign-in link"}
            </button>
          </form>
          <Link className="mt-6 inline-block font-semibold underline underline-offset-4" href={localizedPath(lang, "/resellers#ansok")}>
            {sv ? "Vill du ansöka om ÅF-konto?" : "Want to apply for a reseller account?"}
          </Link>
        </>
      )}
    </section>
  );
}
