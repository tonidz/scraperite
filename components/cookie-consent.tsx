"use client";

import { localizedPath } from "@/i18n/paths";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { splitLocalePath } from "@/i18n/paths";
import { Button } from "@/components/ui/button";
import { cookiePreferenceSeconds, openCookieSettingsEvent, saveCookiePreferences, useCookiePreferences } from "@/lib/cookie-preferences";

const cookieButtonClass = "bg-white text-black hover:text-black";

export function CookieConsent({ lang, analyticsId }: { lang: "sv" | "en"; analyticsId?: string }) {
  const sv = lang === "sv";
  const pathname = usePathname() ?? "";
  const preferences = useCookiePreferences();
  const [hydrated, setHydrated] = useState(false);
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState({ statistics: false, video: false });
  const lastPage = useRef("");
  const id = analyticsId && /^G-[A-Z0-9]{5,20}$/.test(analyticsId) ? analyticsId : null;
  const statistics = Boolean(id && preferences?.statistics);
  const publicPage = /^(?:\/|\/(?:collections|products\/prod_[a-zA-Z0-9_]+|use-cases|blade-guide|demo)\/?)$/.test(splitLocalePath(pathname).path);

  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const open = () => {
      setDraft({ statistics: preferences?.statistics ?? false, video: preferences?.video ?? false });
      setEditing(true);
    };
    window.addEventListener(openCookieSettingsEvent, open);
    return () => window.removeEventListener(openCookieSettingsEvent, open);
  }, [preferences?.statistics, preferences?.video]);
  useEffect(() => {
    if (!id) return;
    Reflect.set(window, `ga-disable-${id}`, !statistics || !publicPage);
    if (!statistics || !publicPage) {
      lastPage.current = "";
      return;
    }
    if (!ready || pathname === lastPage.current) return;
    const runtime = window as Window & { dataLayer?: IArguments[] };
    const layer = (runtime.dataLayer ??= []);
    if (!runtime.gtag) {
      runtime.gtag = function () { layer.push(arguments); };
      runtime.gtag("js", new Date());
    }
    runtime.gtag("config", id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: cookiePreferenceSeconds, page_location: new URL(pathname, location.origin).href, page_referrer: "",
    });
    runtime.gtag("event", "page_view", { page_location: new URL(pathname, location.origin).href, page_referrer: "" });
    lastPage.current = pathname;
  }, [id, publicPage, pathname, ready, statistics]);

  function save(statisticsChoice: boolean, videoChoice: boolean) {
    if (id && !statisticsChoice) Reflect.set(window, `ga-disable-${id}`, true);
    saveCookiePreferences(statisticsChoice, videoChoice);
    setEditing(false);
  }

  return <>
    {id && statistics && publicPage && <Script strategy="afterInteractive" key={id}
      src={`https://www.googletagmanager.com/gtag/js?id=${id}`} onReady={() => setReady(true)} />}
    {hydrated && (editing || !preferences) && (
      <aside className="fixed inset-x-0 bottom-0 z-[60] border-t border-[var(--button-orange-hover)] bg-[var(--button-orange)] p-4 text-white shadow-lg sm:p-6" aria-labelledby="cookie-title">
        <div className="mx-auto max-w-[1160px] space-y-3">
          <h2 id="cookie-title" className="text-lg font-bold">{sv ? "Dina cookieval" : "Your cookie choices"}</h2>
          <p className="text-sm">{sv
            ? "Nödvändig lagring håller igång varukorgen och inloggningen. Du väljer om vi får använda statistik och externa videor."
            : "Essential storage keeps your cart and sign-in working. You can choose analytics and external videos."}
            {" "}<Link href={localizedPath(lang, "/cookie-policy")} className="underline">{sv ? "Cookiepolicy" : "Cookie policy"}</Link>
          </p>
          {editing && <div className="flex flex-wrap gap-4 text-sm">
            {id && <label><input type="checkbox" checked={draft.statistics} onChange={(event) => setDraft({ ...draft, statistics: event.target.checked })} /> {sv ? "Besöksstatistik" : "Analytics"}</label>}
            <label><input type="checkbox" checked={draft.video} onChange={(event) => setDraft({ ...draft, video: event.target.checked })} /> {sv ? "Externa videor" : "External videos"}</label>
          </div>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className={cookieButtonClass} type="button" onClick={() => save(false, false)}>{sv ? "Bara nödvändiga" : "Essential only"}</Button>
            <Button variant="outline" className={cookieButtonClass} type="button" onClick={() => save(Boolean(id), true)}>{sv ? "Tillåt alla" : "Allow all"}</Button>
            {editing ? <Button variant="outline" className={cookieButtonClass} type="button" onClick={() => save(Boolean(id && draft.statistics), draft.video)}>
              {sv ? "Spara val" : "Save choices"}
            </Button> : <Button variant="outline" className={cookieButtonClass} type="button" onClick={() => setEditing(true)}>{sv ? "Välj själv" : "Choose settings"}</Button>}
          </div>
        </div>
      </aside>
    )}
  </>;
}
