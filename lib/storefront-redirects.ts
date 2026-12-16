import { localizedPath, splitLocalePath } from "@/i18n/paths";
import { topicForUseCaseId } from "@/lib/use-cases";
import { legacyStorefrontHosts, siteOrigin } from "@/lib/site-url";

const retiredLocalePattern = /^\/(sv|da|nb|nn|no)(?=\/|$)/;
const useCaseDetailPattern = /^\/(en\/)?use-cases\/([^/]+)\/?$/;
const useCaseIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export type StorefrontRequest = {
  protocol: string;
  host: string;
  pathname: string;
  search: string;
};

function normalizeProtocol(protocol: string) {
  const value = protocol.replace(/:$/, "").toLowerCase();
  return value === "http" || value === "https" ? `${value}:` : "https:";
}

export function storefrontRedirect(input: StorefrontRequest): { href: string; status: 301 | 308 } | null {
  const hostname = input.host.split(":")[0].toLowerCase();
  const legacyHost = (legacyStorefrontHosts as readonly string[]).includes(hostname);
  let pathname = input.pathname || "/";
  let search = input.search;
  let hash = "";
  let legacyPath = false;

  const retired = pathname.match(retiredLocalePattern);
  if (retired) {
    pathname = pathname.slice(retired[0].length) || "/";
    if (!pathname.startsWith("/")) pathname = `/${pathname}`;
    legacyPath = true;
  }

  const detail = pathname.match(useCaseDetailPattern);
  if (detail) {
    let id = detail[2];
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw segment when it is not valid percent-encoding.
    }
    const topic = topicForUseCaseId(id);
    if (topic || useCaseIdPattern.test(id) || retired) {
      pathname = `${detail[1] ? "/en" : ""}/use-cases`;
      if (topic) {
        const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
        params.set("topic", topic);
        const query = params.toString();
        search = query ? `?${query}` : "";
        hash = "#omraden";
      }
      legacyPath = true;
    }
  }

  const route = splitLocalePath(pathname);
  const canonicalPath = localizedPath(route.lang, route.path);
  if (canonicalPath !== pathname) pathname = canonicalPath;

  const canonical = siteOrigin();
  const protocol = !legacyHost && hostname === canonical.hostname && canonical.protocol === "https:"
    ? "https:"
    : normalizeProtocol(input.protocol);
  const origin = legacyHost ? canonical : new URL(`${protocol}//${input.host}`);
  const target = new URL(`${pathname}${search}${hash}`, origin);
  const current = new URL(`${protocol}//${input.host}${input.pathname}${input.search}`);
  if (target.href === current.href) return null;
  return { href: target.href, status: legacyHost || legacyPath ? 301 : 308 };
}
