import { staticPageMetadata } from "@/lib/storefront-seo";
import { getDictionary } from '@/i18n/get-dictionary'
import type { ValidLocale } from '@/i18n/config'
import { GuideIntro } from '@/components/guide/guide-intro'
import { BladeGuide } from '@/components/guide/blade-guide'

export default async function GuidePage({
  params: routeParams,
}: {
  params: Promise<{ lang: ValidLocale }>
}) {
  const { lang } = await routeParams;
  const dict = await getDictionary(lang)

  const sv = lang === "sv";
  return (
    <section className="bg-[#FBF8F4] px-5 py-12 text-[#1F1B17] sm:px-8 sm:py-16">
      <div className="mx-auto max-w-[1160px] space-y-8">
        <header className="space-y-3">
          <h1 className="text-4xl font-extrabold">{sv ? "Se hur plastbladen fungerar" : "See how the plastic blades work"}</h1>
          <p className="max-w-prose leading-relaxed">{sv
            ? "Chris visar hur de olika bladen böjer sig och vad du kan tänka på när du väljer blad för glas, lack eller andra ytor."
            : "Chris demonstrates how the blades flex and what to consider when choosing a blade for glass, paint or other surfaces."}</p>
        </header>
        <GuideIntro text={dict.plasticGuide.intro} />
        <BladeGuide dict={dict.plasticGuide} />
      </div>
    </section>
  );
}

export const generateMetadata = staticPageMetadata("/demo");
