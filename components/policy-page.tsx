import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { Building2, ClipboardCheck, Cookie, FileText, Scale, ShieldCheck, ShoppingBag, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import type { ValidLocale } from "@/i18n/config";
import { bricolage } from "@/lib/fonts";
import type { PolicySection } from "@/lib/store-terms";

const topics = [
  ["purchase-terms", "Köpvillkor", "Terms of sale", ShoppingBag],
  ["returns", "Ångerrätt & retur", "Withdrawal & returns", Undo2],
  ["complaints", "Reklamation", "Complaints", ClipboardCheck],
  ["privacy-policy", "Integritetspolicy (GDPR)", "Privacy policy (GDPR)", ShieldCheck],
  ["cookie-policy", "Cookies", "Cookies", Cookie],
  ["use-terms", "Användarvillkor", "Terms of use", FileText],
  ["disputes", "Tvistlösning", "Dispute resolution", Scale],
  ["company-details", "Företagsuppgifter", "Company details", Building2],
] as const;

export function PolicyPage({ title, summary, sections, children, topic, lang = "sv" }: {
  title: string;
  summary?: string;
  sections: PolicySection[];
  children?: ReactNode;
  topic?: (typeof topics)[number][0];
  lang?: ValidLocale;
}) {
  if (!topic) {
    return (
      <article className="mx-auto max-w-[780px] space-y-8 px-5 py-12 text-[#1F1B17] sm:px-8 sm:py-16">
        <header className="space-y-3">
          <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
          {summary && <p className="max-w-prose leading-relaxed text-[#5E554D]">{summary}</p>}
        </header>
        {children}
      </article>
    );
  }

  const sv = lang === "sv";
  const pageTitle = sv ? "Villkor och integritet" : "Terms and privacy";
  const Icon = topics.find(([key]) => key === topic)?.[3] ?? FileText;

  return (
    <div className={`${bricolage.variable} mx-auto max-w-[1224px] px-5 pb-20 pt-6 text-[#1F1B17] sm:px-8 sm:pb-24`}>
      <nav className="flex items-center gap-2 text-sm text-[#5E554D]" aria-label={sv ? "Brödsmulor" : "Breadcrumb"}>
        <Link href={localizedPath(lang)} className="hover:underline">{sv ? "Start" : "Home"}</Link>
        <span aria-hidden="true">/</span><span>{pageTitle}</span>
      </nav>
      <header className="mb-9 mt-6 space-y-3">
        <h1 className="text-4xl font-extrabold tracking-tight [font-family:var(--font-bricolage)] sm:text-[56px] sm:leading-tight">{pageTitle}</h1>
        <p className="max-w-prose leading-relaxed text-[#5E554D]">
          {sv ? "Så fungerar köp, returer och personuppgifter hos ScrapeRite. Välj ett ämne i menyn."
            : "How orders, returns and personal data work at ScrapeRite. Choose a topic from the menu."}
        </p>
        <p className="text-sm text-[#5E554D]">{sv ? "Uppdaterad 3 december 2026" : "Updated 3 December 2026"}</p>
      </header>
      <div className="grid items-start gap-6 min-[961px]:grid-cols-[266px_minmax(0,1fr)] min-[961px]:gap-8">
        <nav className="rounded-2xl border border-[#ECE4DB] bg-white p-3 min-[961px]:sticky min-[961px]:top-24"
          aria-label={sv ? "Innehåll" : "Contents"}>
          <p className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-[#5E554D]">{sv ? "Innehåll" : "Contents"}</p>
          <ul className="grid gap-1 min-[490px]:grid-cols-2 min-[961px]:grid-cols-1">
            {topics.map(([key, swedish, english, TopicIcon]) => (
              <li key={key}>
                <Link href={localizedPath(lang, `/${key}`)} aria-current={key === topic ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm ${key === topic
                    ? "bg-[#FDEBDD] font-bold" : "hover:bg-[#FBF8F4]"}`}>
                  <TopicIcon size={16} aria-hidden="true" className="shrink-0" />
                  {sv ? swedish : english}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="min-w-0 rounded-[24px] border border-[#ECE4DB] bg-white px-5 py-6 sm:px-8 sm:py-7">
          <header className="mb-5 flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FDEBDD]"><Icon size={21} aria-hidden="true" /></span>
            <h2 className="text-[28px] font-bold leading-tight [font-family:var(--font-bricolage)]">{title}</h2>
          </header>
          {summary && <p className="mb-4 leading-relaxed text-[#5E554D]">{summary}</p>}
          <div className="divide-y border-y border-[#ECE4DB]">
            {sections.map(({ heading, paragraphs }) => (
              <section key={heading} className="grid gap-2 py-4 sm:grid-cols-[minmax(120px,0.28fr)_1fr] sm:gap-6">
                <h3 className="font-bold">{heading}</h3>
                <div className="space-y-3 text-[15px] leading-relaxed text-[#413A32]">
                  {paragraphs.map((text) => <p key={text} className="break-words">{text}</p>)}
                </div>
              </section>
            ))}
          </div>
          {children && <div className="mt-5">{children}</div>}
        </article>
      </div>
    </div>
  );
}
