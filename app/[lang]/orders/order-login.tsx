import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { Mail } from "lucide-react";
import type { GuestDestination } from "@/lib/guest-order-destination";
import type { ValidLocale } from "@/i18n/config";
import { confirmOrderLink, requestOrderLink } from "./actions";
import { OrderBrand, orderPortalClassName } from "./order-brand";
import styles from "./orders.module.css";

export function OrderLogin({ lang, state, confirm, destination }: {
  lang: ValidLocale;
  state?: string;
  confirm?: boolean;
  destination?: GuestDestination;
}) {
  const sv = lang === "sv";
  const path = localizedPath(lang, "/orders");
  const sent = state === "sent";
  const application = confirm && destination === "reseller-application";
  const confirmTitle = destination === "resellers" ? (sv ? "Öppna återförsäljarportalen" : "Open the reseller portal") : (sv ? "Öppna Mina order" : "Open My orders");
  const title = application ? (sv ? "Bekräfta din ÅF-ansökan" : "Confirm your reseller application")
    : confirm ? confirmTitle
    : sent ? (sv ? "Kolla din inkorg" : "Check your inbox")
    : (sv ? "Logga in" : "Sign in");
  const description = application
    ? (sv ? "Bekräfta din e-postadress för att skicka ansökan till ScrapeRite." : "Confirm your email address to submit your application to ScrapeRite.")
    : confirm
    ? (sv ? "Bekräfta att du vill logga in med länken från ditt mejl." : "Confirm that you want to sign in with the link from your email.")
    : sent
      ? (sv ? "Öppna inloggningslänken i mejlet. Den gäller i fem minuter." : "Open the sign-in link in the email. It expires in five minutes.")
      : (sv ? "Skriv din e-post så skickar vi en inloggningslänk." : "Enter your email and we’ll send you a sign-in link.");
  const error = state === "expired" ? (sv ? "Länken har gått ut eller redan använts. Beställ en ny länk här." : "Your link expired or has already been used. Request a new link here.")
    : state === "email" ? (sv ? "Ange en giltig e-postadress." : "Enter a valid email address.")
    : state === "unavailable" ? (sv ? "Vi kunde inte slutföra inloggningen. Försök igen om en stund." : "We couldn’t complete sign-in. Please try again in a moment.")
    : null;

  return (
    <section className={orderPortalClassName} data-order-portal>
      <div className={styles.login}>
        <div className={styles.loginAside}>
          <OrderBrand lang={lang} dark />
          <div className={styles.loginIntro}>
            <h1>{sv ? "Inga lösenord." : "No passwords."}<br /><span>{sv ? "Bara din e-post." : "Just your email."}</span></h1>
            <p>{sv
              ? "Vi mejlar en säker länk. Den fungerar en gång och går ut efter fem minuter."
              : "We’ll email you a secure, single-use link that expires in five minutes."}</p>
          </div>
          <div className={styles.loginCards}>
            <div>
              <strong>{sv ? "Handlat som privatperson?" : "Shopping for yourself?"}</strong>
              <p>{sv
                ? "Använd e-posten från ditt köp. Du ser dina order och kan skriva ut kvitton."
                : "Use the email from your purchase to see your orders and print your receipts."}</p>
            </div>
            <div>
              <strong>{sv ? "Återförsäljare?" : "Reseller?"}</strong>
              <Link href={localizedPath(lang, "/resellers/login")}>{sv ? "Till återförsäljarinloggningen" : "Go to reseller sign-in"}</Link>
            </div>
          </div>
        </div>
        <div className={styles.loginMain}>
          <div className={styles.loginContent}>
            {sent && <div className={styles.inboxIcon}><Mail aria-hidden="true" size={34} /></div>}
            <div>
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
            {error && <p role="alert" className={styles.notice}>{error}</p>}
            {confirm ? (
              <form action={confirmOrderLink.bind(null, lang, destination)}>
                <button className={styles.primary} type="submit">{application ? (sv ? "Bekräfta och skicka ansökan" : "Confirm and submit application") : (sv ? "Logga in" : "Sign in")}</button>
              </form>
            ) : sent ? (
              <Link href={path}>{sv ? "Fel e-post? Försök igen" : "Wrong email? Try again"}</Link>
            ) : (
              <form action={requestOrderLink.bind(null, lang)} className={styles.emailForm}>
                <label htmlFor="order-email">{sv ? "E-postadress" : "Email address"}</label>
                <input id="order-email" name="email" type="email" autoComplete="email" maxLength={254} required
                  placeholder={sv ? "namn@exempel.se" : "name@example.com"} />
                <button className={styles.primary} type="submit">
                  <Mail aria-hidden="true" size={20} /> {sv ? "Skicka inloggningslänk" : "Send sign-in link"}
                </button>
              </form>
            )}
            {!sent && !confirm && <p className={styles.privacy}>
              <Link href={localizedPath(lang, "/privacy-policy")}>{sv ? "Integritetspolicy" : "Privacy policy"}</Link>
            </p>}
          </div>
        </div>
      </div>
    </section>
  );
}
