import { NextResponse } from 'next/server'
import { verifyStripeWebhook, handleStripeWebhookEvent } from '@/lib/stripe/webhooks'
import { headers } from 'next/headers'

export async function POST(req: Request) {
  const body = await req.text()
  const headersList = await headers()
  const signature = headersList.get('stripe-signature')

  if (!signature) {
    return NextResponse.json(
      { error: 'No stripe signature found' },
      { status: 400 }
    )
  }

  let event
  try {
    event = await verifyStripeWebhook(body, signature)
  } catch {
    return NextResponse.json({ error: 'Invalid Stripe signature' }, { status: 400 })
  }

  try {
    await handleStripeWebhookEvent(event)
    
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook processing failed:', event.id, error instanceof Error ? error.message : 'Unexpected error')
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}

export const dynamic = 'force-dynamic'
