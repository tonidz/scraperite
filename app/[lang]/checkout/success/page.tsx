import { localizedPath } from "@/i18n/paths";
import type { ValidLocale } from '@/i18n/config'
import { PurchaseTracker } from '@/components/analytics/purchase-tracker'
import { Button } from '@/components/ui/button'
import { readPurchaseAnalytics } from '@/lib/stripe/purchase-analytics'
import Link from 'next/link'

export default async function CheckoutSuccessPage({
  params: routeParams,
  searchParams: routeSearchParams,
}: {
  params: Promise<{ lang: ValidLocale }>
  searchParams: Promise<{ session_id?: string | string[] }>
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  const sessionId = Array.isArray(searchParams.session_id) ? searchParams.session_id[0] : searchParams.session_id;
  const purchase = sessionId ? await readPurchaseAnalytics(sessionId) : null;
  const sv = lang === "sv"

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center">
      {purchase && <PurchaseTracker purchase={purchase} />}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">{sv ? "Tack för din order!" : "Thank you for your order!"}</h1>
        <p className="text-gray-600 mb-8">
          {sv ? "Orderbekräftelsen skickas till din e-post." : "We’ll send the order confirmation by email."}
        </p>
        <Link href={localizedPath(lang)}>
          <Button>{sv ? "Fortsätt handla" : "Continue shopping"}</Button>
        </Link>
        <div className="mt-4 flex flex-wrap justify-center gap-4 underline">
          <Link href={localizedPath(lang, "/orders")}>{sv ? "Mina order" : "My orders"}</Link>
          <Link href={localizedPath(lang, "/withdrawal")}>{sv ? "Ångra köp" : "Withdraw from a purchase"}</Link>
        </div>
      </div>
    </div>
  )
}