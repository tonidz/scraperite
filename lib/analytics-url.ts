export const attributionQueryParameters = [
  "gclid",
  "gbraid",
  "wbraid",
  "dclid",
  "fbclid",
  "ttclid",
  "msclkid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
] as const;

const maximumAttributionValueLength = 512;
const emailLikeValue = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let capturedLandingHref: string | null = null;

function defaultBaseUrl() {
  return typeof window === "undefined" ? "https://skraparatt.se" : window.location.origin;
}

function parseHttpUrl(input: string, baseUrl = defaultBaseUrl()) {
  if (!input) return null;
  try {
    const url = new URL(input, baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.username = "";
    url.password = "";
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function isSafeAttributionValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maximumAttributionValueLength) return false;
  if (emailLikeValue.test(trimmed)) return false;
  return true;
}

export function allowlistedAttributionParams(input: string, baseUrl?: string) {
  const url = parseHttpUrl(input, baseUrl);
  const kept = new URLSearchParams();
  if (!url) return kept;
  for (const parameter of attributionQueryParameters) {
    const value = url.searchParams.get(parameter);
    if (value !== null && isSafeAttributionValue(value)) kept.set(parameter, value.trim());
  }
  return kept;
}

export function sanitizePageLocation(input: string, baseUrl?: string) {
  const url = parseHttpUrl(input, baseUrl);
  if (!url) return "";
  const kept = allowlistedAttributionParams(url.href, url.origin);
  url.search = kept.toString();
  return url.href;
}

export function sanitizePageReferrer(referrer: string, baseUrl?: string) {
  const url = parseHttpUrl(referrer, baseUrl);
  if (!url) return "";
  url.search = "";
  return `${url.origin}${url.pathname}`;
}

export function captureLandingAttribution(href?: string) {
  if (capturedLandingHref !== null) return capturedLandingHref;
  const source = href ?? (typeof window === "undefined" ? "" : window.location.href);
  if (!source) return "";
  capturedLandingHref = source;
  return capturedLandingHref;
}

export function resetLandingAttribution() {
  capturedLandingHref = null;
}

export function pageLocationForAnalytics(currentHref: string, includeLandingAttribution: boolean, baseUrl?: string) {
  const sanitizedCurrent = sanitizePageLocation(currentHref, baseUrl);
  if (!includeLandingAttribution || !sanitizedCurrent) return sanitizedCurrent;
  const currentUrl = parseHttpUrl(sanitizedCurrent, baseUrl);
  if (!currentUrl) return sanitizedCurrent;
  const landingParams = allowlistedAttributionParams(capturedLandingHref ?? currentHref, baseUrl);
  for (const parameter of attributionQueryParameters) {
    if (currentUrl.searchParams.has(parameter)) continue;
    const landingValue = landingParams.get(parameter);
    if (landingValue) currentUrl.searchParams.set(parameter, landingValue);
  }
  currentUrl.search = allowlistedAttributionParams(currentUrl.href, currentUrl.origin).toString();
  return currentUrl.href;
}

export function pageReferrerForAnalytics(previousPageLocation: string, documentReferrer: string, baseUrl?: string) {
  if (previousPageLocation) return sanitizePageReferrer(previousPageLocation, baseUrl);
  return sanitizePageReferrer(documentReferrer, baseUrl);
}
