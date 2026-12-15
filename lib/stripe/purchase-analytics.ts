import type { PurchaseAnalytics } from "@/lib/analytics";
import { roundMoney } from "@/lib/analytics";
import { isCheckoutSuccessPath, storefrontOrigins } from "@/lib/site-url";
import type Stripe from "stripe";

const sessionIdPattern = /^cs_[A-Za-z0-9_]{8,}$/;

function belongsToStorefront(session: Stripe.Checkout.Session) {
  if (session.metadata?.storefront === "scraperite") return true;
  if (!session.success_url) return false;
  try {
    const url = new URL(session.success_url);
    return storefrontOrigins().includes(url.origin) && isCheckoutSuccessPath(url.pathname);
  } catch {
    return false;
  }
}

function lineItem(item: Stripe.LineItem, index: number): PurchaseAnalytics["items"][number] | null {
  const quantity = item.quantity ?? 0;
  if (quantity < 1) return null;
  const price = item.price;
  const product = price && typeof price.product === "object" ? price.product : null;
  const metadata = product && "metadata" in product ? product.metadata : {};
  const description = item.description?.trim() || "ScrapeRite";
  const separator = description.indexOf(" · ");
  const name = separator === -1 ? description : description.slice(0, separator);
  const variant = separator === -1 ? undefined : description.slice(separator + 3);
  const unitAmount = price?.unit_amount ?? Math.round(item.amount_total / quantity);
  return {
    item_id: metadata.storefront_product_id || price?.id || item.id || name,
    item_name: name,
    item_brand: "ScrapeRite",
    ...(variant ? { item_variant: variant } : {}),
    price: roundMoney(unitAmount / 100),
    quantity,
    index,
  };
}

export async function readPurchaseAnalytics(sessionId: string): Promise<PurchaseAnalytics | null> {
  if (!process.env.STRIPE_SECRET_KEY || !sessionIdPattern.test(sessionId)) return null;
  try {
    const { stripe } = await import("@/lib/stripe/server");
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items.data.price.product"],
    });
    if (!belongsToStorefront(session) || session.mode !== "payment" || session.status !== "complete") return null;
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return null;
    const items = (session.line_items?.data ?? []).flatMap((item, index) => {
      const line = lineItem(item, index);
      return line ? [line] : [];
    });
    const value = items.length
      ? roundMoney(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
      : roundMoney((session.amount_subtotal ?? 0) / 100);
    return {
      transactionId: session.id,
      value,
      currency: (session.currency ?? "sek").toUpperCase(),
      shipping: roundMoney((session.total_details?.amount_shipping ?? 0) / 100),
      tax: roundMoney((session.total_details?.amount_tax ?? 0) / 100),
      items,
    };
  } catch (error) {
    console.error("Could not read the checkout session for analytics", error);
    return null;
  }
}
