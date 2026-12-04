import { localizedPath } from "@/i18n/paths";
import type { ValidLocale } from '@/i18n/config'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default async function CheckoutSuccessPage({
  params: routeParams,
}: {
  params: Promise<{ lang: ValidLocale }>
}) {
  const { lang } = await routeParams;
  const sv = lang === "sv"

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center">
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