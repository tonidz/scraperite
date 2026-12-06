import { productIdFromReference, productSlug } from "./product-slugs";
import { defaultLocale, type ValidLocale } from "./config";

export function localePrefix(lang?: string) {
  return lang === "en" ? "/en" : "";
}

export function localizedPath(lang?: string, path = "/") {
  const prefix = localePrefix(lang);
  const [, pathname, suffix] = /^(.*?)([?#].*)?$/.exec(path) ?? [];
  const route = pathname ?? path;
  const tail = suffix ?? "";
  if (route === "/") return (prefix || "/") + tail;
  if (route === "/collections" || route === "/produkter") {
    return (lang === "en" ? "/en/collections" : "/produkter") + tail;
  }
  const product = route.match(/^\/(?:products|produkter)\/([^/]+)$/);
  if (product) {
    const slug = productSlug(productIdFromReference(product[1]));
    return (lang === "en" ? "/en/products/" : "/produkter/") + slug + tail;
  }
  return prefix + path;
}

export function splitLocalePath(pathname: string): { lang: ValidLocale; path: string; prefixed: boolean } {
  const match = pathname.match(/^\/(en|sv)(?=\/|$)/);
  return {
    lang: match?.[1] === "en" ? "en" : defaultLocale,
    path: (match ? pathname.slice(match[0].length) || "/" : pathname).replace(/^\/{2,}/, "/"),
    prefixed: Boolean(match),
  };
}

export function internalStorefrontPath(path: string) {
  if (path === "/produkter") return "/collections";
  const product = path.match(/^\/(?:products|produkter)\/([^/]+)$/);
  return product ? `/products/${productIdFromReference(product[1])}` : path;
}
