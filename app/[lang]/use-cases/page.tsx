import { localizedPath } from "@/i18n/paths";
import { staticPageMetadata } from "@/lib/storefront-seo";
import Link from "next/link";
import { ArrowRight, Car, Factory, Home, LayoutGrid, Lightbulb, Sailboat } from "lucide-react";
import { PostsGrid } from "@/components/posts/posts-grid";
import { UseCaseVideo } from "@/components/use-cases/use-case-video";
import styles from "@/components/use-cases/use-cases.module.css";
import type { ValidLocale } from "@/i18n/config";
import { bricolage } from "@/lib/fonts";
import { getUseCases, parseUseCaseTopic, useCaseLabel as getUseCaseLabel, useCaseTopics } from "@/lib/use-cases";
import { createClient } from "@/lib/supabase/server";

const icons = { hem: Home, bil: Car, bat: Sailboat, industri: Factory };

export default async function UseCasesPage({
  params: routeParams,
  searchParams: routeSearchParams,
}: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ topic?: string | string[] }>;
}) {
  const { lang } = await routeParams;
  const { topic: param } = await routeSearchParams;
  const sv = lang === "sv";
  const topic = parseUseCaseTopic(param);
  const items = getUseCases(lang, topic);
  const path = localizedPath(lang, "/use-cases");
  const filters = [undefined, ...useCaseTopics];
  const supabase = await createClient();
  const { data: posts } = await supabase.from("posts").select("*").order("created_at", { ascending: false });

  return (
    <section className={`${styles.page} ${bricolage.variable}`} data-storefront-uses>
      <div className={styles.container}>
        <nav className={styles.breadcrumb} aria-label={sv ? "Brödsmulor" : "Breadcrumb"}>
          <Link href={localizedPath(lang)}>{sv ? "Start" : "Home"}</Link>
          <span aria-hidden="true">/</span><span aria-current="page">{sv ? "Användning" : "Uses"}</span>
        </nav>
        <div className={styles.intro}>
          <h1>{sv ? <>Skrapa rätt på <span>olika ytor</span></> : <>Where do you <span>scrape?</span></>}</h1>
          <p>{sv ? "Så kan du använda en plastskrapa för att ta bort klistermärken, färgstänk och kåda. Välj yta för att hitta rätt plastblad och teknik." :
            "Find tips for home, your car, your boat and work. Choose an area to see where a plastic blade can help."}</p>
        </div>

        <nav id="omraden" className={styles.filters} aria-label={sv ? "Filtrera användningsområden" : "Filter uses"}>
          {filters.map((filter) => {
            const Icon = filter ? icons[filter] : LayoutGrid;
            const label = filter ? getUseCaseLabel(filter, lang) : (sv ? "Alla" : "All");
            const count = getUseCases(lang, filter).length;
            return (
              <Link key={filter ?? "all"} href={filter ? `${path}?topic=${filter}#omraden` : `${path}#omraden`}
                aria-current={filter === topic ? "page" : undefined} className={styles.filter}>
                <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span>
                <span>{label}<small>{count} {sv ? "områden" : "uses"}</small></span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.cardGrid}>
          {items.map((item) => {
            const Icon = icons[item.category];
            return (
              <article key={item.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.icon}><Icon size={26} aria-hidden="true" /></span>
                  <div className={styles.cardLabels}>
                    <span className={styles.tag}>{getUseCaseLabel(item.category, lang)}</span>
                    <Link href={localizedPath(lang, "/demo")} className={styles.demoBadge}>
                      Demo <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                <div className={styles.tip}><Lightbulb size={18} aria-hidden="true" /><p><strong>{sv ? "Tips" : "Tip"}</strong> {item.tip}</p></div>
              </article>
            );
          })}
        </div>

        <section className={styles.guide}>
          <div className={styles.guideIntro}>
            <p>{sv ? "Bladguide" : "Blade guide"}</p>
            <h2>{sv ? "Osäker på vilket blad du ska välja?" : "Unsure which blade to choose?"}</h2>
            <p>{sv ? "Färgen visar vilket blad det är. Bladguiden hjälper dig att hitta rätt för ytan och det som ska bort." :
              "Colour identifies the blade. Use the guide to find the right one for your surface and the material you need to remove."}</p>
            <div className={styles.actions}>
              <Link href={localizedPath(lang, "/blade-guide")}>{sv ? "Öppna bladguiden" : "Open the blade guide"}</Link>
              <Link href={localizedPath(lang, "/collections")}>{sv ? "Se sortimentet" : "See all products"}</Link>
            </div>
          </div>
          <UseCaseVideo videoId="29btpnq90OU" swedish={sv} />
        </section>

        {posts && posts.length > 0 && (
          <section className={styles.examples}>
            <h2>{sv ? "Fler exempel" : "More examples"}</h2>
            <PostsGrid posts={posts} columns={3} />
          </section>
        )}
      </div>
    </section>
  );
}

export const generateMetadata = staticPageMetadata("/use-cases");
