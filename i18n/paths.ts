import { defaultLocale, type ValidLocale } from "./config";

export function localePrefix(lang?: string) {
  return lang === "en" ? "/en" : "";
}

export function localizedPath(lang?: string, path = "/") {
  const prefix = localePrefix(lang);
  return path === "/" ? prefix || "/" : prefix + path;
}

export function splitLocalePath(pathname: string): { lang: ValidLocale; path: string; prefixed: boolean } {
  const match = pathname.match(/^\/(en|sv)(?=\/|$)/);
  return {
    lang: match?.[1] === "en" ? "en" : defaultLocale,
    path: (match ? pathname.slice(match[0].length) || "/" : pathname).replace(/^\/{2,}/, "/"),
    prefixed: Boolean(match),
  };
}
