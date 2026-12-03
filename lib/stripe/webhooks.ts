import { localizedPath } from "@/i18n/paths";
import type Stripe from "stripe";
import { company } from "@/lib/company";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";
import { sendCheckoutNotification } from "@/lib/order-mail";
import { guestOrderOrigin } from "@/lib/guest-orders";
import { stripe } from "./server";

export function verifyStripeWebhook(body: string, signature: string) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("Stripe webhook secret is missing");
  return stripe.webhooks.constructEvent(body, signature, secret);
}

export async function handleStripeWebhookEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.status === "expired" && session.metadata?.storefront === "scraperite" &&
          session.metadata.stock_reservation === "1") {
        const { error } = await getSupabaseAdmin().rpc("release_checkout_stock", { p_session_id: session.id });
        if (error) throw new Error("Could not release expired checkout stock");
      }
      break;
    }
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfillCheckout((event.data.object as Stripe.Checkout.Session).id);
      break;
    case "payment_intent.succeeded":
    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const succeeded = event.type === "payment_intent.succeeded";
      const { error } = await getSupabaseAdmin().from("orders")
        .update({ payment_status: succeeded ? "paid" : "failed" })
        .eq("stripe_payment_intent_id", intent.id)
        .in("payment_status", succeeded ? ["pending", "failed"] : ["pending"]);

      if (error) throw new Error("Could not update the order payment status");
      break;
    }
  }
}

function isScraperiteCheckout(session: Stripe.Checkout.Session) {
  const storefront = session.metadata?.storefront;
  if (storefront) return storefront === "scraperite";
  if (!session.success_url) return false;

  // Allow sessions created by the previous checkout during a deployment.
  const allowedOrigins = ["https://scraperite.se", "https://www.scraperite.se"];
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    allowedOrigins.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
  }
  const url = new URL(session.success_url);
  return allowedOrigins.includes(url.origin) && /^\/(?:sv\/|en\/)?checkout\/success\/?$/.test(url.pathname);
}

async function fulfillCheckout(sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (!isScraperiteCheckout(session) || session.mode !== "payment" || session.status !== "complete") return;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;

  const customerEmail = (session.customer_details?.email ?? session.customer_email)?.trim();
  const customerName = session.customer_details?.name ?? "";
  const currency = session.currency;
  if (!customerEmail || !currency || session.amount_subtotal === null || session.amount_total === null) {
    throw new Error("A completed Stripe order is missing required fields");
  }

  const items = [];
  for await (const item of stripe.checkout.sessions.listLineItems(session.id, { limit: 100 })) {
    items.push({
      name: item.description,
      quantity: item.quantity ?? 1,
      unitAmount: item.price?.unit_amount ?? 0,
      total: item.amount_total,
    });
  }
  if (items.length === 0) throw new Error("A completed Stripe order has no line items");

  const shippingAddress = session.shipping_details?.address ?? null;
  const shippingCost = session.shipping_cost?.amount_total ?? 0;
  const total = session.amount_total;
  const lang = session.success_url && new URL(session.success_url).pathname.startsWith("/en/") ? "en" : "sv";
  const supabase = getSupabaseAdmin();
  const { data: orderId, error } = await supabase.rpc("record_scraperite_checkout", {
    p_order: {
      stripe_session_id: session.id,
      stripe_payment_intent_id: typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id ?? null,
      customer_email: customerEmail,
      customer_name: customerName,
      shipping_address: shippingAddress,
      billing_address: session.customer_details?.address ?? null,
      items,
      subtotal: session.amount_subtotal,
      shipping_cost: shippingCost,
      total,
      currency,
      metadata: { ...session.metadata, lang },
    },
  });
  if (error || typeof orderId !== "string") throw new Error("Could not save the Stripe order");

  const address = shippingAddress ? [
    shippingAddress.line1,
    shippingAddress.line2,
    [shippingAddress.postal_code, shippingAddress.city].filter(Boolean).join(" "),
    shippingAddress.country,
  ].filter((line): line is string => Boolean(line)) : undefined;
  const order = { reference: session.id.slice(-8).toUpperCase(), items, total, currency };
  const origin = guestOrderOrigin();
  const attempts = await Promise.allSettled([
    sendCheckoutNotification(orderId, "customer", customerEmail, buildScraperiteEmail({
      event: "customer-order", lang, order, customer: customerName, shipping: shippingCost, address,
      ordersUrl: new URL(localizedPath(lang, "/orders"), origin).href,
    })),
    sendCheckoutNotification(orderId, "admin", process.env.ORDER_NOTIFICATION_EMAIL || company.email, buildScraperiteEmail({
      event: "admin-order", order, customer: customerName, email: customerEmail, channel: "B2C", address,
      adminUrl: new URL(`/admin/orders?order=${orderId}`, origin).href,
    })),
  ]);
  if (attempts.some((attempt) => attempt.status === "rejected")) {
    throw new Error("One or more order notifications are still pending");
  }
}
