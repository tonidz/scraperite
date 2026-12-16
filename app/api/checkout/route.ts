import { localizedPath } from "@/i18n/paths";
import { siteOrigin } from "@/lib/site-url";
import { NextResponse } from 'next/server'
import { createCheckoutSession } from '@/lib/stripe/checkout'
import { CheckoutCartError, CheckoutPricesChanged, CheckoutStockChanged, parseCheckoutItems } from '@/lib/stripe/checkout-cart'
import { logger } from '@/lib/utils/logger'

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json()
    if (!body || typeof body !== 'object') {
      throw new CheckoutCartError('Varukorgen är ogiltig.')
    }

    const { items, lang, successUrl: previousSuccessUrl } = body as Record<string, unknown>
    // Older storefront tabs still send a success URL. Read the locale only.
    const previousLocale = typeof previousSuccessUrl === 'string'
      ? previousSuccessUrl.match(/\/(en|sv)\/checkout\/success\/?$/)?.[1]
      : undefined
    const locale = lang === 'en' || (lang === undefined && previousLocale === 'en') ? 'en' : 'sv'
    const { origin } = siteOrigin()
    const session = await createCheckoutSession({
      items: parseCheckoutItems(items),
      successUrl: `${origin}${localizedPath(locale, "/checkout/success")}`,
      cancelUrl: `${origin}${localizedPath(locale, "/checkout/cancel")}`,
    })

    return NextResponse.json({ sessionId: session.id, url: session.url })
  } catch (error) {
    if (error instanceof CheckoutPricesChanged) {
      return NextResponse.json({ prices: error.prices }, { status: 409 })
    }
    if (error instanceof CheckoutStockChanged) {
      return NextResponse.json({ code: 'stock' }, { status: 409 })
    }
    if (error instanceof CheckoutCartError || error instanceof SyntaxError) {
      return NextResponse.json(
        { error: error instanceof CheckoutCartError ? error.message : 'Varukorgen är ogiltig.' },
        { status: 400 }
      )
    }
    logger.error('Stripe checkout error', error, {
      endpoint: '/api/checkout',
    })
    return NextResponse.json(
      { error: 'Error creating checkout session' },
      { status: 500 }
    )
  }
}
