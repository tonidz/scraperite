import { localizedPath } from "@/i18n/paths";
import { NextRequest, NextResponse } from "next/server";
import { guestOrderOrigin, guestSessionHash, readGuestOrders } from "@/lib/guest-orders";
import { stripe } from "@/lib/stripe/server";

export async function GET(_request: NextRequest, { params: routeParams }: { params: Promise<{ id: string; lang: string }> }) {
  const params = await routeParams;
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  const path = localizedPath(params.lang, "/orders");
  const sessionHash = await guestSessionHash();

  if (!sessionHash) return NextResponse.redirect(new URL(path, guestOrderOrigin()), { headers });
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(params.id)) {
    return new NextResponse(null, { status: 404, headers });
  }

  try {
    const [order] = await readGuestOrders(sessionHash, params.id);
    if (!order) return new NextResponse(null, { status: 404, headers });

    let intentId = order.stripe_payment_intent_id;
    if (!intentId && order.stripe_session_id) {
      const session = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      intentId = typeof session.payment_intent === "string" ? session.payment_intent : null;
    }
    if (intentId) {
      const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ["latest_charge"] });
      const charge = intent.latest_charge;
      if (intent.status === "succeeded" && charge && typeof charge !== "string" && charge.receipt_url) {
        const receipt = new URL(charge.receipt_url);
        if (receipt.protocol === "https:" && receipt.hostname === "pay.stripe.com") {
          return NextResponse.redirect(receipt, { headers });
        }
      }
    }
  } catch {
    console.error("Could not retrieve a Stripe receipt for a verified order");
  }

  return NextResponse.redirect(new URL(`${path}?state=receipt`, guestOrderOrigin()), { headers });
}
