const canonicalProductionOrigin = "https://skraparatt.se";

export const legacyStorefrontHosts = [
  "scraperite.se",
  "www.scraperite.se",
  "www.skraparatt.se",
] as const;

export function siteOrigin() {
  const fallback = process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : canonicalProductionOrigin;
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let url: URL;
  try {
    url = new URL(configured || fallback);
  } catch {
    url = new URL(fallback);
  }
  if ((legacyStorefrontHosts as readonly string[]).includes(url.hostname.toLowerCase())) {
    return new URL(canonicalProductionOrigin);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return new URL(fallback);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return new URL(canonicalProductionOrigin);
  return new URL(`${url.protocol}//${url.host}`);
}

export function storefrontOrigins() {
  const origins = new Set<string>([
    canonicalProductionOrigin,
    "https://www.skraparatt.se",
    "https://scraperite.se",
    "https://www.scraperite.se",
    siteOrigin().origin,
  ]);
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      origins.add(new URL(configured).origin);
    } catch {
      // Ignore a malformed site URL and keep the known storefront origins.
    }
  }
  return Array.from(origins);
}

export function isCheckoutSuccessPath(pathname: string) {
  return /^\/(?:sv\/|en\/)?checkout\/success\/?$/.test(pathname);
}
