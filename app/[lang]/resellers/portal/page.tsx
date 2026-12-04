import { localizedPath } from "@/i18n/paths";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getResellerSession, type ResellerPrice } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { availableStock, listShopProducts } from "@/lib/shop-catalog";
import { formatCurrency, RESELLER_MINIMUM_SHIPPING_AMOUNT } from "@/lib/stripe/config";
import { signOutOfOrders } from "../../orders/actions";
import { placeResellerOrder } from "../actions";
import { CatalogRow } from "./catalog-row";

export default async function ResellerCatalog({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ state?: string; order?: string }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  const sv = lang === "sv";
  const session = await getResellerSession();
  if (session?.account?.status !== "approved") return redirect(localizedPath(lang, "/resellers/login"));
  const account = session.account;
  const supabase = getSupabaseAdmin();

  const [catalog, products, existing] = await Promise.all([
    supabase.rpc("read_reseller_pricing", { p_session_hash: session.hash }),
    listShopProducts(true),
    supabase.from("reseller_orders").select("id,purchase_order,created_at,total_ex_vat,status")
      .eq("application_id", account.id).order("created_at", { ascending: false }).limit(30),
  ]);
  if (catalog.error || existing.error) throw new Error("The reseller catalog could not be loaded");
  const prices = catalog.data as ResellerPrice[];
  const confirmed = existing.data?.find((order) => order.id === searchParams.order);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const stockForPrice = (price: ResellerPrice) => {
    const product = productsById.get(price.stripe_product_id);
    return product ? availableStock(product) : null;
  };
  const orderMessage = searchParams.state === "prices"
    ? (sv ? "Katalogpriset har ändrats. Kontrollera de nya priserna och lägg ordern igen." : "Catalog prices have changed. Review the new prices and submit the order again.")
    : searchParams.state === "stock"
      ? (sv ? "Lagersaldot har ändrats. Kontrollera antalet på varje rad och lägg ordern igen." : "Stock has changed. Check the quantity on each line and submit the order again.")
      : (sv ? "Kontrollera antal och orderreferens och försök igen." : "Check quantities and the PO reference and try again.");

  return (
    <section className="min-h-screen bg-[#FBF8F4] px-5 py-10 text-[#1F1B17]">
      <div className="mx-auto max-w-[1160px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><h1 className="text-4xl font-extrabold">{sv ? "Katalog" : "Catalog"}</h1><p>{account.company_name} · {sv ? "Återförsäljare" : "Reseller"}</p></div>
          <form action={signOutOfOrders.bind(null, lang, "resellers")}><button type="submit" className="rounded-full border px-5 py-2">{sv ? "Logga ut" : "Sign out"}</button></form>
        </header>
        {confirmed && <p role="status" className="rounded-xl bg-green-100 p-4">{sv ? "Order mottagen" : "Order received"} #{confirmed.id.slice(0, 8).toUpperCase()}</p>}
        {searchParams.state && <p role="alert" className="rounded-xl bg-[#FDEBDD] p-4">{orderMessage}</p>}
        <form action={placeResellerOrder.bind(null, lang)} className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
          <input type="hidden" name="request_id" value={randomUUID()} />
          <div className="divide-y rounded-2xl border border-[#ECE4DB] bg-white">
            {prices.map((price) => <CatalogRow key={`${price.stripe_product_id}:${price.package_sku}`} price={price}
              name={productsById.get(price.stripe_product_id)?.name ?? price.package_sku}
              stock={stockForPrice(price)} sv={sv} disabled={!account.invoice_enabled} />)}
            {!prices.length && <p className="p-5">{sv ? "Katalogen är inte publicerad ännu." : "The catalog has not been published yet."}</p>}
          </div>
          <aside className="grid gap-4 rounded-2xl bg-[#1F1B17] p-6 text-white">
            <h2 className="text-2xl font-bold">{sv ? "Din order" : "Your order"}</h2>
            {account.invoice_enabled ? <>
              <label>{sv ? "Er referens / PO-nummer" : "Your PO reference"}
                <input className="mt-1 w-full rounded-lg border border-[#5E554D] bg-[#2A2520] p-3" name="purchase_order" maxLength={100} />
              </label>
              <p>{sv
                ? `Frakt från ${formatCurrency(RESELLER_MINIMUM_SHIPPING_AMOUNT / 100)}. Beloppet beror på försändelsens storlek och läggs på fakturan.`
                : `Shipping from ${formatCurrency(RESELLER_MINIMUM_SHIPPING_AMOUNT / 100)}. The charge depends on shipment size and is added to the invoice.`}</p>
              <button className="rounded-full bg-[#F26B1D] px-5 py-3 font-bold text-[#1F1B17] disabled:opacity-50" disabled={!prices.some((price) => stockForPrice(price) !== 0)}>{sv ? "Lägg order" : "Place order"}</button>
            </> : <p>{sv ? "Ett betalningssätt behöver aktiveras för ert konto innan ni kan beställa." :
              "A payment method needs to be enabled for your account before you can order."}</p>}
          </aside>
        </form>
        <section>
          <h2 className="mb-3 text-2xl font-semibold">{sv ? "Tidigare order" : "Past orders"}</h2>
          {existing.data?.length ? <ul className="space-y-2">{existing.data.map((order) => (
            <li key={order.id}><Link href={`?order=${order.id}`}>#{order.id.slice(0, 8).toUpperCase()} · {order.purchase_order || "–"} · {formatCurrency(order.total_ex_vat / 100)} {sv ? "exkl. moms och frakt" : "excl. VAT and shipping"}</Link></li>
          ))}</ul> : <p>{sv ? "Inga order ännu." : "No orders yet."}</p>}
        </section>
      </div>
    </section>
  );
}
