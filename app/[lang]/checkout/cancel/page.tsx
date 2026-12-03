import { localizedPath } from "@/i18n/paths";
import type { ValidLocale } from '@/i18n/config'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default async function CheckoutCancelPage({
  params: routeParams,
}: {
  params: Promise<{ lang: ValidLocale }>
}) {
  const { lang } = await routeParams;
  const sv = lang === "sv"

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">{sv ? "Kassan avbröts" : "Checkout cancelled"}</h1>
        <p className="text-gray-600 mb-8">
          {sv ? "Du kan återgå till butiken och fortsätta handla." : "You can return to the shop and continue shopping."}
        </p>
        <Link href={localizedPath(lang)}>
          <Button>{sv ? "Tillbaka till butiken" : "Return to shop"}</Button>
        </Link>
      </div>
    </div>
  )
}
