import Link from "next/link";
import { Check, ExternalLink, Mail, Phone } from "lucide-react";
import { BladeGuide } from "@/components/guide/blade-guide";
import { demoBlades, demoLevels, demoSurfaces } from "@/components/guide/demo-blades";
import type { ValidLocale } from "@/i18n/config";
import { localizedPath } from "@/i18n/paths";
import { company } from "@/lib/company";
import { bricolage } from "@/lib/fonts";
import { staticPageMetadata } from "@/lib/storefront-seo";

const container = "mx-auto max-w-[1160px] px-5 sm:px-8";
const title = "[font-family:var(--font-bricolage)] text-[clamp(2rem,3.6vw,3rem)] font-extrabold leading-tight tracking-tight";

export default async function DemoPage({ params }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await params;
  const sv = lang === "sv";
  const blades = demoBlades(lang);
  const levels = demoLevels[lang];
  const metrics = [
    { key: "hardness", label: sv ? "Hårdhet" : "Hardness" },
    { key: "flexibility", label: sv ? "Flexibilitet" : "Flexibility" },
  ] as const;

  return (
    <div className={`${bricolage.variable} bg-[#FBF8F4] text-[#1F1B17]`}>
      <section className="bg-[#1F1B17] text-[#F4EEE8]">
        <div className={`${container} grid gap-7 pb-10 pt-8 sm:pb-14 sm:pt-12`}>
          <nav aria-label={sv ? "Brödsmulor" : "Breadcrumb"} className="flex items-center gap-2 text-sm text-[#DED5CD]">
            <Link href={localizedPath(lang)} className="hover:underline">{sv ? "Start" : "Home"}</Link>
            <span aria-hidden="true">/</span><span aria-current="page">Demo</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h1 className="max-w-[13ch] [font-family:var(--font-bricolage)] text-[clamp(2.375rem,4.6vw,4rem)] font-extrabold leading-none tracking-tight">
              {sv ? "Se hur plastbladen fungerar" : "See how the plastic blades work"}
            </h1>
            <p className="max-w-lg leading-relaxed text-[#E8E0D8] sm:text-lg">{sv
              ? "Chris visar hur bladen böjer sig och vad du ska tänka på när du väljer blad för glas, lack eller andra ytor. Han testar varje blad med händerna och en tång."
              : "Chris demonstrates how the blades flex and what to consider when choosing a blade for glass, paintwork or other surfaces. He tests each blade by hand and with pliers."}</p>
          </div>
          <BladeGuide lang={lang} blades={blades} />
        </div>
      </section>

      <section className={`${container} grid gap-6 pb-8 pt-14 sm:pt-[88px]`} aria-labelledby="blade-comparison">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 id="blade-comparison" className={title}>{sv ? "Bladen jämförda" : "The blades compared"}</h2>
          <p className="max-w-lg text-[#5E554D]">{sv
            ? "Varje färg är ett blad. Staplarna visar relativa skillnader i hårdhet och flexibilitet inom sortimentet."
            : "Each colour represents a blade. The bars show relative differences in hardness and flexibility across the range."}</p>
        </div>
        <div className="grid gap-7 rounded-[24px] border border-[#ECE4DB] bg-white p-5 md:grid-cols-2 sm:p-7">
          {metrics.map(({ key, label }) => <section key={key} className="grid gap-3">
            <h3 className="[font-family:var(--font-bricolage)] text-xl font-extrabold">{label}</h3>
            <ul className="grid gap-3">
              {blades.map(blade => <li key={blade.id} className="grid grid-cols-[minmax(96px,1fr)_2fr] items-center gap-2 text-sm sm:gap-3">
                <span>{blade.name}<span className="sr-only"> {levels[blade[key] - 1]}</span></span>
                <span className="h-2.5 rounded-full bg-[#F1EAE2]" aria-hidden="true">
                  <span className="block h-full rounded-full" style={{ backgroundColor: blade.color, width: `${blade[key] * 20}%` }} />
                </span>
              </li>)}
            </ul>
          </section>)}
        </div>
      </section>

      <section className={`${container} grid gap-6 pb-8 pt-10 sm:pt-14`} aria-labelledby="surface-guide">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 id="surface-guide" className={title}>{sv ? "Guide: vilket blad till vilken yta?" : "Guide: which blade for which surface?"}</h2>
          <Link href={localizedPath(lang, "/collections")} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-semibold underline underline-offset-4">
            {sv ? "Öppna katalogen (ny flik)" : "Open the catalog (new tab)"}<ExternalLink size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="relative overflow-x-auto rounded-[24px] border border-[#ECE4DB] bg-white" tabIndex={0} role="region" aria-labelledby="surface-guide">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-[#F6F3EF]">
              <tr><th scope="col" className="px-4 py-4 text-left sm:px-6">{sv ? "Yta" : "Surface"}</th>
                {blades.map(blade => <th key={blade.id} scope="col" className="px-2 py-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: blade.color }} aria-hidden="true" />{blade.short}
                  </span>
                </th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE4DB]">
              {demoSurfaces.map(surface => <tr key={surface.sv}>
                <th scope="row" className="px-4 py-3.5 text-left font-semibold sm:px-6">{surface[lang]}</th>
                {blades.map(blade => {
                  const suitable = surface.blades.some(id => id === blade.id);
                  return <td key={blade.id} className="px-2 py-3.5 text-center">
                    {suitable
                      ? <><Check className="mx-auto text-[#98400D]" size={18} aria-hidden="true" /><span className="sr-only">{sv ? "Rekommenderat" : "Recommended"}</span></>
                      : <><span className="text-[#756B62]" aria-hidden="true">–</span><span className="sr-only">{sv ? "Ingen rekommendation här" : "No recommendation listed"}</span></>}
                  </td>;
                })}
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-[#5E554D]">{sv
          ? "Prova alltid bladet på en liten, undanskymd del av ytan först."
          : "Always test the blade on a small, out-of-sight area first."}</p>
      </section>

      <section className={`${container} pb-16 pt-5 sm:pb-28 sm:pt-8`}>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[32px] bg-[var(--button-orange)] px-6 py-9 text-white sm:px-12">
          <div>
            <h2 className="[font-family:var(--font-bricolage)] text-2xl font-extrabold sm:text-3xl">{sv ? "Frågor om vilket blad du ska välja?" : "Questions about choosing a blade?"}</h2>
            <p className="mt-1">{sv ? "Hör av dig – vi hjälper gärna till." : "Get in touch and we’ll be happy to help."}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={`mailto:${company.email}`} className="flex min-h-[52px] items-center gap-2 rounded-full bg-[#1F1B17] px-5 font-bold text-white">
              <Mail size={18} aria-hidden="true" />{company.email}
            </a>
            <a href={company.phoneLink} className="flex min-h-[52px] items-center gap-2 rounded-full bg-white px-5 font-bold text-[#1F1B17]">
              <Phone size={18} aria-hidden="true" />{company.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export const generateMetadata = staticPageMetadata("/demo");
