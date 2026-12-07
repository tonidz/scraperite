import { localizedPath } from "@/i18n/paths";
import type Stripe from "stripe";
import { stripe } from "./server";
import { CURRENCY, ALLOWED_COUNTRIES, SHIPPING_OPTIONS, qualifiesForFreeShipping } from "./config";
import { CheckoutCartError, CheckoutPricesChanged, CheckoutStockChanged, type CheckoutItem } from "./checkout-cart";
import { readShopProduct, shopPackageAmount, type ShopProduct } from "@/lib/shop-catalog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface CreateCheckoutSessionParams {
  items: CheckoutItem[];
  successUrl: string;
  cancelUrl: string;
}

type StripeLine = Stripe.Checkout.SessionCreateParams.LineItem;

type PricedCheckoutItem = CheckoutItem & {
  amount: number;
  line: StripeLine;
};

async function priceShopItems(items: CheckoutItem[]): Promise<PricedCheckoutItem[]> {
  const productRequests = new Map<string, Promise<ShopProduct | null>>();
  return Promise.all(items.map(async (item) => {
    let request = productRequests.get(item.productId);
    if (!request) {
      request = readShopProduct(item.productId);
      productRequests.set(item.productId, request);
    }
    const product = await request;
    const pack = product?.packages.find((option) => option.id === item.priceId && option.active);
    if (!product?.active || !pack) throw new CheckoutCartError("En artikel i varukorgen är inte längre till salu.");
    const amount = shopPackageAmount(pack);

    return {
      ...item,
      amount,
      line: {
        price_data: {
          product_data: {
            name: (pack.label ? `${product.name} · ${pack.label}` : product.name).slice(0, 250),
            metadata: { storefront_product_id: product.id, storefront_package_id: pack.id },
          },
          currency: CURRENCY.toLowerCase(),
          unit_amount: amount,
          tax_behavior: pack.tax_behavior ?? undefined,
        },
        quantity: item.quantity,
      },
    };
  }));
}

export async function createCheckoutSession({ items, successUrl, cancelUrl }: CreateCheckoutSessionParams) {
  const pricedItems = await priceShopItems(items);
  const changed = pricedItems.filter((item) => item.expectedUnitAmount !== item.amount);
  if (changed.length) {
    throw new CheckoutPricesChanged(changed.map(({ productId, priceId, amount }) => ({ productId, priceId, amount })));
  }

  const subtotal = pricedItems.reduce((sum, item) => sum + item.amount * item.quantity, 0);
  const shipsFree = qualifiesForFreeShipping(subtotal);

  const checkoutUrl = new URL(successUrl);
  const lang = checkoutUrl.pathname.startsWith("/en/") ? "en" : "sv";
  const termsUrl = new URL(localizedPath(lang, "/purchase-terms"), checkoutUrl.origin).href;
  const withdrawalUrl = new URL(localizedPath(lang, "/withdrawal"), checkoutUrl.origin).href;
  const termsLabel = lang === "en" ? "Terms of sale" : "Köpvillkor";
  const withdrawalLabel = lang === "en" ? "Withdraw from a purchase" : "Ångra köp";

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card", "klarna"],
    custom_text: { submit: { message: `[${termsLabel}](${termsUrl}) · [${withdrawalLabel}](${withdrawalUrl})` } },
    billing_address_collection: "required",
    line_items: pricedItems.map((item) => item.line),
    metadata: { storefront: "scraperite", stock_reservation: "1" },
    mode: "payment",
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: cancelUrl,
    shipping_address_collection: { allowed_countries: [...ALLOWED_COUNTRIES] },
    shipping_options: SHIPPING_OPTIONS.map((option) => ({
      shipping_rate_data: {
        type: "fixed_amount",
        fixed_amount: { amount: shipsFree ? 0 : option.amount, currency: CURRENCY.toLowerCase() },
        display_name: option.name,
        delivery_estimate: {
          minimum: { unit: "business_day", value: option.estimatedDays.min },
          maximum: { unit: "business_day", value: option.estimatedDays.max },
        },
      },
    })),
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  const { error } = await getSupabaseAdmin().rpc("reserve_checkout_stock", {
    p_session_id: session.id,
    p_expires_at: new Date(session.expires_at * 1000).toISOString(),
    p_items: pricedItems.map(({ productId, quantity }) => ({ product_id: productId, quantity })),
  });
  // Return the URL only once the full basket has been reserved.
  if (error?.code === "P1001") {
    await stripe.checkout.sessions.expire(session.id).catch(() => {
      // An unpublished Checkout Session will still expire on its own.
    });
    throw new CheckoutStockChanged();
  }
  if (error) throw new Error("Could not reserve checkout stock");
  return session;
}
