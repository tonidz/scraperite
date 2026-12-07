import Image from "next/image";
import Link from "next/link";
import { localePrefix, localizedPath } from "@/i18n/paths";
import { BrandLogo } from "@/components/brand-logo";
import { ChevronDown, Instagram, Youtube } from "lucide-react";
import { bricolage } from "@/lib/fonts";
import { company, socialLinks } from "@/lib/company";
import type { ValidLocale } from "@/i18n/config";
import { FooterCookieButton } from "./footer-cookie-button";
import styles from "./footer.module.css";

interface FooterProps {
  lang: ValidLocale;
  dict: {
    resellers: string;
    privacy: string;
    cookieSettings: string;
  };
}

export function Footer({ dict, lang }: FooterProps) {
  const sv = lang === "sv";
  const base = localePrefix(lang);
  const policies = [
    { href: `${base}/purchase-terms`, label: sv ? "Köpvillkor" : "Terms of sale" },
    { href: `${base}/use-terms`, label: sv ? "Användarvillkor" : "Terms of use" },
    { href: `${base}/privacy-policy`, label: dict.privacy },
    { href: `${base}/cookie-policy`, label: sv ? "Cookiepolicy" : "Cookie policy" },
    { href: `${base}/disputes`, label: sv ? "Tvistlösning (ARN)" : "Dispute resolution (ARN)" },
  ];
  const groups = [
    { title: sv ? "Handla" : "Shop", links: [
      [localizedPath(lang, "/collections"), sv ? "Alla produkter" : "All products"],
      [`${base}/use-cases`, sv ? "Hitta efter yta" : "Find by surface"],
      [`${base}/blade-guide`, sv ? "Bladguide" : "Blade guide"],
    ] },
    { title: sv ? "Kundservice" : "Customer service", includesSupport: true, links: [
      [`${base}/orders`, sv ? "Mina order & kvitton" : "My orders & receipts"],
      [`${base}/returns`, sv ? "Retur & ångerrätt" : "Returns & withdrawal"],
      [`${base}/withdrawal`, sv ? "Ångra köp" : "Withdraw from a purchase"],
      [`${base}/complaints`, sv ? "Reklamation" : "Complaints"],
      [`${base}/company-details`, sv ? "Företagsuppgifter" : "Company details"],
    ] },
    { title: sv ? "Återförsäljare" : "Resellers", links: [
      [`${base}/resellers`, sv ? "Bli återförsäljare" : "Become a reseller"],
      [`${base}/resellers/login`, sv ? "Logga in i portalen" : "Sign in to the portal"],
    ] },
  ];
  const linkStyle = "transition-colors hover:text-white hover:underline focus-visible:underline";
  const supportLinks = <>
    <li><a href={`mailto:${company.email}`} className={linkStyle}>{company.email}</a></li>
    <li><a href={company.phoneLink} className={linkStyle}>{company.phone}</a></li>
  </>;
  const policyLinks = <>
    {policies.map(({ href, label }) => <li key={href}><Link className={linkStyle} href={href}>{label}</Link></li>)}
    <li><FooterCookieButton label={dict.cookieSettings} /></li>
  </>;
  const groupLinks = (group: (typeof groups)[number]) =>
    group.links.map(([href, label]) => <li key={href}><Link className={linkStyle} href={href}>{label}</Link></li>);
  const brandLink = <Link href={localizedPath(lang)} className="block w-fit"><BrandLogo dark width={182} /></Link>;
  const copyright = `© ${new Date().getFullYear()} ${company.name}`;
  const deliveryAndPayment = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span>{sv ? "Vi skickar med" : "We ship with"}</span>
        <span className="inline-flex h-8 items-center rounded bg-white px-2">
          <Image src="/footer/postnord.jpg" alt="PostNord" width={80} height={15} />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={sv ? "Betalning" : "Payment"}>
        <a href="https://stripe.com" className="rounded focus-visible:outline focus-visible:outline-offset-2">
          <Image src="/footer/stripe.svg" alt={sv ? "Betalning via Stripe" : "Powered by Stripe"}
            width={141} height={32} />
        </a>
        <Image src="/footer/apple-pay.svg" alt="Apple Pay" width={50} height={32} />
        <Image src="/klarna.svg" alt="Klarna" width={44} height={44} />
        <span className="flex h-8 items-center gap-2 rounded bg-white px-2">
          <Image src="/visa.svg" alt="Visa" width={28} height={28} />
          <Image src="/mastercard.svg" alt="Mastercard" width={28} height={28} />
        </span>
      </div>
    </div>
  );

  return (
    <footer id="kontakt" className={`${bricolage.variable} scroll-mt-20 bg-[#1F1B17] text-[#F4EEE8]`}>
      <div className={`${styles.regular} mx-auto max-w-[1160px] px-5 pb-8 pt-12 sm:px-8 sm:pt-16`}>
        <div className="grid gap-8 sm:grid-cols-2 min-[961px]:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            {brandLink}
            <p className="text-sm text-[#DED5CD]">{sv ? "Plastblad och skrapor för hemmet, bilen och jobbet." :
              "Plastic blades and scrapers for home, your car and work."}</p>
            <dl className="space-y-1 text-sm text-[#DED5CD]">
              <div><dt className="sr-only">{sv ? "Företag" : "Company"}</dt><dd>{company.name}</dd></div>
              <div><dt className="inline">{sv ? "Org.nr " : "Company number "}</dt><dd className="inline">{company.organizationNumber}</dd></div>
              <div><dt className="inline">{sv ? "Momsnr " : "VAT number "}</dt><dd className="inline">{company.vatNumber}</dd></div>
              <div><dt className="sr-only">{sv ? "Adress" : "Address"}</dt><dd>{company.street}<br />{company.city}</dd></div>
            </dl>
          </div>
          {groups.map((group) => (
            <nav aria-label={group.title} key={group.title}>
              <h2 className="mb-3 text-sm font-bold">{group.title}</h2>
              <ul className="space-y-2 text-sm text-[#DED5CD]">
                {groupLinks(group)}
                {group.includesSupport && supportLinks}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-[#4A423B] py-5 text-sm">
          {deliveryAndPayment}
          <div className="flex items-center gap-4">
            <a href={socialLinks.instagram} aria-label="ScrapeRite på Instagram" className={linkStyle}><Instagram aria-hidden="true" size={20} /></a>
            <a href={socialLinks.youtube} aria-label="ScrapeRite på YouTube" className={linkStyle}><Youtube aria-hidden="true" size={22} /></a>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-4 border-t border-[#4A423B] pt-5 text-sm text-[#DED5CD]">
          <p>{copyright}</p>
          <nav aria-label={sv ? "Juridisk information" : "Legal information"}>
            <ul className="flex flex-wrap gap-3 sm:gap-5">
              {policyLinks}
            </ul>
          </nav>
        </div>
      </div>
      <div className={styles.compact}>
        {brandLink}
        <p className={styles.contact}>
          {company.name} · {company.street}, {company.city}<br />
          <a className={linkStyle} href={`mailto:${company.email}`}>{company.email}</a>
          {" · "}
          <a className={linkStyle} href={company.phoneLink}>{company.phone}</a>
        </p>
        <div>
          {groups.map(group => <details key={group.title}>
            <summary>{group.title}<ChevronDown size={18} aria-hidden="true" /></summary>
            <ul>{groupLinks(group)}</ul>
          </details>)}
          <details>
            <summary>{sv ? "Villkor & integritet" : "Terms & privacy"}<ChevronDown size={18} aria-hidden="true" /></summary>
            <ul>{policyLinks}</ul>
          </details>
        </div>
        <div className="text-sm">{deliveryAndPayment}</div>
        <p className={styles.copyright}>{copyright}</p>
      </div>
    </footer>
  );
}
