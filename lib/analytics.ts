import { splitLocalePath } from "@/i18n/paths";
import { CURRENCY } from "@/lib/stripe/config";

export const analyticsReadyEvent = "scraperite-analytics-ready";
export const analyticsCurrency = CURRENCY;

const privateStorefrontPath = /^\/(?:admin|orders|staff-login|login|reset-password|update-password|resellers\/(?:login|portal))(?:\/|$)/;

let analyticsActive = false;

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
  index?: number;
};

export type PurchaseAnalytics = {
  transactionId: string;
  value: number;
  currency: string;
  shipping: number;
  tax: number;
  items: AnalyticsItem[];
};

export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function storefrontAnalyticsPath(pathname: string) {
  return !privateStorefrontPath.test(splitLocalePath(pathname).path);
}

export function setStorefrontAnalyticsActive(active: boolean) {
  analyticsActive = active;
  if (active && typeof window !== "undefined") {
    window.dispatchEvent(new Event(analyticsReadyEvent));
  }
}

export function trackAnalyticsEvent(name: string, params: Record<string, unknown>) {
  if (!analyticsActive || typeof window === "undefined" || typeof window.gtag !== "function") return false;
  try {
    window.gtag("event", name, params);
    return true;
  } catch {
    return false;
  }
}

export function sendPurchaseEvent(purchase: PurchaseAnalytics) {
  if (typeof window === "undefined") return false;
  const storageKey = `scraperite-purchase:${purchase.transactionId}`;
  try {
    if (sessionStorage.getItem(storageKey)) return false;
  } catch {
    return false;
  }
  const sent = trackAnalyticsEvent("purchase", {
    transaction_id: purchase.transactionId,
    value: purchase.value,
    currency: purchase.currency,
    shipping: purchase.shipping,
    tax: purchase.tax,
    items: purchase.items,
  });
  if (!sent) return false;
  try {
    sessionStorage.setItem(storageKey, "1");
  } catch {
    // The event was sent. A later reload may send it once more if storage is blocked.
  }
  return true;
}
