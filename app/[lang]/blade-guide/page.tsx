import Link from "next/link";
import { Check, Magnet, Shield, ZapOff } from "lucide-react";
import type { ReactNode } from "react";
import { blades, edgeProperties, propertyLabels, shapes, solvents, surfaces } from "@/components/blade-guide/guide-data";
import { locales, type ValidLocale } from "@/i18n/config";
import { localizedPath } from "@/i18n/paths";
import { company } from "@/lib/company";
import { bricolage } from "@/lib/fonts";
import { staticPageMetadata } from "@/lib/storefront-seo";
import styles from "./page.module.css";

const jumps = [
  { id: "material", sv: "Bladen", en: "Blades" },
  { id: "kant", sv: "Kantegenskaper", en: "Edge properties" },
  { id: "ytor", sv: "Ytor", en: "Surfaces" },
  { id: "temp", sv: "Temperatur", en: "Temperature" },
  { id: "kemi", sv: "Lösningsmedel", en: "Solvents" },
  { id: "typer", sv: "Typer", en: "Blade shapes" },
] as const;

const temperatureTicks = [-50, 0, 50, 100];
const scalePosition = (degrees: number) => ((degrees + 60) / 190) * 100;
const displayTemperature = (degrees: number) => degrees < 0 ? `−${Math.abs(degrees)}` : `+${degrees}`;

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-heading`}>
      <div className={styles.sectionHeader}>
        <h2 id={`${id}-heading`}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Comparison({ lang, id, label, rows }: {
  lang: ValidLocale;
  id: string;
  label: string;
  rows: { name: string; cells: ReactNode[] }[];
}) {
  return (
    <div className={styles.tableFrame} role="region" aria-labelledby={`${id}-heading`} tabIndex={0}>
      <table className={styles.table} aria-labelledby={`${id}-heading`}>
        <thead>
          <tr>
            <th scope="col">{label}</th>
            {blades.map(blade => (
              <th key={blade.id} scope="col">
                <span className={styles.columnLabel}>
                  <span className={styles.swatch} style={{ backgroundColor: blade.color }} aria-hidden="true" />
                  {blade[lang].colorName}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, cells }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {blades.map((blade, index) => <td key={blade.id}>{cells[index]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BladeShape({ id }: { id: (typeof shapes)[number]["id"] }) {
  return (
    <svg width="120" height="64" viewBox="0 0 120 64" fill="#F26B1D" aria-hidden="true">
      {id === "curvey" ? <path d="M14 14 H106 V36 Q60 62 14 36 Z" /> :
        id === "wide" ? <rect x="4" y="18" width="112" height="28" rx="3" /> :
          <rect x="14" y="14" width="92" height="36" rx="3" />}
    </svg>
  );
}

export function generateStaticParams() {
  return locales.map(lang => ({ lang }));
}

export default async function BladeGuidePage({ params }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await params;
  const sv = lang === "sv";
  const guideName = sv ? "Bladguide" : "Blade guide";
  const temperature = sv ? "Temperatur" : "Temperature";
  const listed = sv ? "Anges i katalogen" : "Listed in the catalogue";
  const unlisted = sv ? "Ingen uppgift" : "Unlisted";
  const tempRange = (min: number, max: number) => `${displayTemperature(min)} ${sv ? "till" : "to"} ${displayTemperature(max)} °C`;

  return (
    <div className={`${bricolage.variable} ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="bladguide-heading">
        <div className={styles.heroInner}>
          <nav className={styles.breadcrumb} aria-label={sv ? "Brödsmulor" : "Breadcrumb"}>
            <Link href={localizedPath(lang)}>{sv ? "Start" : "Home"}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{guideName}</span>
          </nav>
          <div className={styles.heroContent}>
            <div className={styles.intro}>
              <span className={styles.kicker}>{guideName}</span>
              <h1 id="bladguide-heading">{sv ? "Att välja rätt blad" : "Choosing the right blade"}</h1>
              <p>{sv
                ? "Bladen är gjorda av tekniska plaster för många olika användningsområden. Både ytan och rengöringsmedlet påverkar valet. Fel lösningsmedel kan skada bladet eller underlaget."
                : "The blades use engineered plastics for a wide range of tasks. The surface and the cleaning agent both matter. The wrong solvent can damage the blade or the surface underneath."}</p>
            </div>
            <div className={styles.formula}>
              <span>{sv ? "Substans" : "Residue"}</span><b>+</b>
              <span>{sv ? "Yta" : "Surface"}</span><b>+</b>
              <span>{sv ? "Lösningsmedel" : "Solvent"}</span><b>=</b>
              <span>{sv ? "Rätt blad" : "Right blade"}</span>
            </div>
          </div>
          <nav className={styles.jumps} aria-label={sv ? "Hoppa till" : "Jump to"}>
            {jumps.map(jump => <a key={jump.id} href={`#${jump.id}`}>{jump[lang]}</a>)}
          </nav>
        </div>
      </section>

      <Section id="material" title={sv ? "Fyra material – fyra blad" : "Four materials, four blades"}
        description={sv ? "Färgen visar materialet. Välj efter hur känslig ytan är och hur envis smutsen är." : "The colour identifies the material. Choose based on how delicate the surface is and how firmly the residue is stuck."}>
        <div className={styles.bladeGrid}>
          {blades.map(blade => (
            <article key={blade.id} className={`${styles.card} ${styles.bladeCard}`}>
              <div className={styles.bladeArt}>
                <svg width="120" height="60" viewBox="0 0 120 60" aria-hidden="true">
                  <g transform="rotate(-8 60 30)">
                    <rect x="12" y="10" width="96" height="40" rx="3" fill={blade.color} />
                    <path d="M12 40h96v7a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3Z" fill={blade.edge} />
                    <rect x="20" y="16" width="44" height="5" rx="2.5" fill="#FFF" opacity=".35" />
                  </g>
                </svg>
                <span className={styles.code}>{blade.code}</span>
              </div>
              <div className={styles.bladeBody}>
                <h3>{blade[lang].name}</h3>
                <p>{blade[lang].description}</p>
                <ul>
                  {blade[lang].uses.map(use => <li key={use}><Check aria-hidden="true" size={16} />{use}</li>)}
                </ul>
                <div className={styles.bladeRange}><span>{temperature}</span><strong>{tempRange(blade.min, blade.max)}</strong></div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section id="kant" title={jumps[1][lang]} description={sv ? "Hur bladets egg beter sig mot ytan." : "How the blade edge behaves against the surface."}>
        <Comparison lang={lang} id="kant" label={sv ? "Egenskap" : "Property"}
          rows={edgeProperties.map(property => ({
            name: property[lang],
            cells: property.values.map(value => <span className={styles.property} data-value={value} key={value}>{propertyLabels[lang][value]}</span>),
          }))} />
      </Section>

      <Section id="ytor" title={jumps[2][lang]}
        description={sv ? "Blad som tillverkaren anger för respektive yttyp. Prova på en liten, undanskymd yta först." : "Blades listed by the manufacturer for each surface type. Test on a small, inconspicuous area first."}>
        <Comparison lang={lang} id="ytor" label={sv ? "Yta" : "Surface"}
          rows={surfaces.map(surface => ({
            name: surface[lang],
            cells: blades.map(blade => surface.matches.includes(blade.id) ? (
              <span className={styles.surfaceMatch} key={blade.id}>
                <Check size={17} aria-hidden="true" /><span className="sr-only">{listed}</span>
              </span>
            ) : <span className={styles.unlisted} key={blade.id}><span aria-hidden="true">–</span><span className="sr-only">{unlisted}</span></span>),
          }))} />
      </Section>

      <Section id="temp" title={temperature} description={sv ? "Lägsta och högsta arbetstemperatur på samma skala." : "Minimum and maximum working temperatures on a shared scale."}>
        <div className={styles.temperatureChart}>
          {blades.map(blade => (
            <div className={styles.temperatureRow} key={blade.id}>
              <span className={styles.columnLabel}>
                <span className={styles.swatch} style={{ backgroundColor: blade.color }} aria-hidden="true" />{blade[lang].colorName}
              </span>
              <span className={styles.rangeTrack} aria-hidden="true">
                <span style={{ left: `${scalePosition(blade.min)}%`, width: `${scalePosition(blade.max) - scalePosition(blade.min)}%`, backgroundColor: blade.color }} />
              </span>
              <span className={styles.rangeLabel}>{tempRange(blade.min, blade.max)}</span>
            </div>
          ))}
          <div className={styles.temperatureRow} aria-hidden="true">
            <div className={styles.scale}>
              {temperatureTicks.map(tick => <span key={tick} style={{ left: `${scalePosition(tick)}%` }}>{tick}°</span>)}
            </div>
          </div>
        </div>
      </Section>

      <Section id="kemi" title={jumps[4][lang]} description={sv ? "Bladens materialtålighet enligt tillverkarens katalog." : "Blade material compatibility according to the manufacturer’s catalogue."}>
        <div className={styles.legend}>
          <span><span className={styles.solventMatch} aria-hidden="true"><Check size={13} /></span>{listed}</span>
          <span><span className={styles.unlisted} aria-hidden="true">–</span>{unlisted}</span>
        </div>
        <Comparison lang={lang} id="kemi" label={sv ? "Kemikalie" : "Chemical"}
          rows={solvents.map(solvent => ({
            name: solvent[lang],
            cells: blades.map(blade => solvent.matches.includes(blade.id) ? (
              <span className={styles.solventMatch} key={blade.id}>
                <Check size={14} aria-hidden="true" /><span className="sr-only">{listed}</span>
              </span>
            ) : <span className={styles.unlisted} key={blade.id}><span aria-hidden="true">–</span><span className="sr-only">{unlisted}</span></span>),
          }))} />
        <p className={styles.note}>
          {sv ? "Uppgifterna gäller bladmaterialet. Följ kemikaliens säkerhetsblad och kontrollera att medlet passar underlaget." : "The data applies to blade materials. Follow the chemical’s safety data sheet and check that the product is suitable for the surface."}
          {" "}
          <a href="https://scraperite.com/media/scraperite-catalog-2024.pdf#page=7">{sv ? "Tillverkarens katalog (PDF)" : "Manufacturer’s catalogue (PDF)"}</a>
        </p>
      </Section>

      <Section id="typer" title={sv ? "Typer och specifikation" : "Blade shapes and specifications"}>
        <div className={styles.shapeGrid}>
          {shapes.map(shape => (
            <article className={`${styles.card} ${styles.infoCard}`} key={shape.id}>
              <div className={styles.shapeArt}><BladeShape id={shape.id} /></div>
              <h3>{shape[lang].title}</h3>
              <p>{shape[lang].description}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="bra-att-veta" title={sv ? "Bra att veta" : "Good to know"}>
        <ul className={styles.features}>
          {[
            { Icon: ZapOff, label: sv ? "Leder inte ström" : "Non-conductive" },
            { Icon: Magnet, label: sv ? "Icke-magnetiska" : "Non-magnetic" },
            { Icon: Shield, label: sv ? "Rostar inte" : "Do not rust" },
          ].map(({ Icon, label }) => <li key={label}><span><Icon size={22} aria-hidden="true" /></span>{label}</li>)}
        </ul>
        <div className={styles.notesGrid}>
          <article className={`${styles.card} ${styles.infoCard}`}>
            <h3>{sv ? "Håll bladet rent" : "Keep the blade clean"}</h3>
            <p>{sv ? "Bladet lyfter bort smutsen från ytan. Torka av eggen efter varje tag så att du inte för tillbaka det du har skrapat loss." : "The blade lifts residue from the surface. Wipe the edge after each pass so you don’t transfer the debris back."}</p>
          </article>
          <article className={`${styles.card} ${styles.infoCard}`}>
            <h3>{sv ? "Återvinning" : "Recycling"}</h3>
            <p>{sv ? "Bladen är märkta med återvinningskod 7 eller PA. Fråga din återförsäljare hur du lämnar tillbaka använda blad." : "Blades are marked with recycling code 7 or PA. Ask your reseller how to return used blades."}</p>
          </article>
        </div>
      </Section>

      <section className={styles.ctaSection} aria-labelledby="guide-help">
        <div className={styles.cta}>
          <div>
            <h2 id="guide-help">{sv ? "Fortfarande osäker?" : "Still unsure?"}</h2>
            <p>{sv ? "Se bladen testas i demon, eller hör av dig så hjälper vi dig." : "See the blades tested in the demo, or contact us for help."}</p>
          </div>
          <div className={styles.actions}>
            <Link href={localizedPath(lang, "/demo")}>{sv ? "Se demon" : "Watch the demo"}</Link>
            <a href={`mailto:${company.email}`}>{sv ? "Kontakta oss" : "Contact us"}</a>
          </div>
        </div>
      </section>
    </div>
  );
}

export const generateMetadata = staticPageMetadata("/blade-guide");
