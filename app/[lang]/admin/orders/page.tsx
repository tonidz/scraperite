import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { shipOrder } from "./actions";

export default async function BackOfficeOrders({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ order?: string; channel?: string; state?: string }>;
}) {
  const params = await routeParams;
  const searchParams = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const path = localizedPath(params.lang, "/admin/orders");
  const supabase = getSupabaseAdmin();
  const isB2b = searchParams.channel === "b2b";
  const resellerOrders = () => supabase.from("reseller_orders")
    .select("id,company_name,customer_email,total_ex_vat,status,lines,created_at,purchase_order");
  const consumerOrders = () => supabase.from("orders")
    .select("id,customer_name,customer_email,items,status,payment_status,total,currency,created_at,stripe_session_id,shipping_address,metadata");
  const orderQuery = isB2b ? resellerOrders : consumerOrders;
  const selectedId = searchParams.order;
  const [list, selected] = await Promise.all([
    orderQuery().order("created_at", { ascending: false }).limit(80),
    selectedId && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(selectedId)
      ? (isB2b ? resellerOrders().eq("id", selectedId).maybeSingle() : consumerOrders().eq("id", selectedId).maybeSingle())
      : null,
  ]);
  const { data: orders, error } = list;
  if (error) throw new Error("Could not read the order list");
  if (selected?.error) throw new Error("Could not read the requested order");
  const order = selected?.data;
  const shipping = order && "stripe_session_id" in order ? order : null;
  const money = (amount: number, currency = "SEK") => new Intl.NumberFormat("sv-SE", { style: "currency", currency }).format(amount / 100);
  const tracking = shipping?.metadata ?? {};
  const { data: sent } = shipping ? await supabase.from("checkout_notifications").select("sent_at")
    .eq("order_id", shipping.id).eq("recipient", "shipping").maybeSingle() : { data: null };

  return (
    <section className="min-h-screen bg-[#FBF8F4] p-6 text-[#1F1B17] lg:p-12">
      <div className="mx-auto max-w-[1160px] space-y-6">
        <nav className="flex flex-wrap gap-5 text-sm font-semibold" aria-label="Orderkanal">
          <Link href={path}>Privatkundsorder</Link>
          <Link href={`${path}?channel=b2b`}>Återförsäljarorder</Link>
        </nav>
        <h1 className="text-4xl font-extrabold">{isB2b ? "Återförsäljarorder" : "Privatkundsorder"}</h1>
        {searchParams.state && <p role="status" className="rounded-xl bg-[#FDEBDD] p-4">
          {searchParams.state === "mail_pending" ? "Ordern är skickad. Fraktmejlet väntar på att kunna skickas." :
            searchParams.state === "tracking" ? "Kontrollera spårningsnumret och länken till paketet." : "Ordern kunde inte markeras som skickad."}
        </p>}
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="divide-y overflow-hidden rounded-2xl border border-[#ECE4DB] bg-white">
            {orders?.map((row) => {
              const buyer = "company_name" in row ? row.company_name : row.customer_name;
              return <Link key={row.id} href={`${path}?order=${row.id}${isB2b ? "&channel=b2b" : ""}`} className="block p-4 hover:bg-[#FDEBDD]">
                <strong>{buyer || row.customer_email}</strong><p className="text-sm">{row.status} · {"total" in row ? money(row.total, row.currency) : money(row.total_ex_vat)}</p>
              </Link>;
            })}
            {!orders?.length && <p className="p-5">Inga order ännu.</p>}
          </div>
          {order && (
            <article className="space-y-4 rounded-2xl border border-[#ECE4DB] bg-white p-5">
              <h2 className="text-2xl font-bold">Order #{shipping ? shipping.stripe_session_id.slice(-8).toUpperCase() : order.id.slice(0, 8).toUpperCase()}</h2>
              <p>{order.customer_email}</p>
              <p>Betalstatus {"payment_status" in order ? order.payment_status : "Faktura"}</p>
              {"total_ex_vat" in order && <p>Varuvärde {money(order.total_ex_vat)} exkl. moms. Frakt läggs på fakturan.</p>}
              <ul className="space-y-1">
                {("items" in order ? order.items : order.lines).map((item: { name?: string; sku?: string; quantity: number }, index: number) =>
                  <li key={index}>{item.quantity} × {item.name ?? item.sku}</li>)}
              </ul>
              {shipping && ((shipping.status === "processing" && shipping.payment_status === "paid") || (shipping.status === "shipped" && tracking.tracking_number && !sent?.sent_at)) && (
                <form action={shipOrder.bind(null, params.lang, shipping.id)} className="grid gap-3 border-t pt-4">
                  <label>Spårningsnummer<input name="tracking_number" maxLength={100} required defaultValue={tracking.tracking_number} className="mt-1 w-full rounded-lg border p-2" /></label>
                  <label>Spårningslänk<input name="tracking_url" type="url" defaultValue={tracking.tracking_url} className="mt-1 w-full rounded-lg border p-2" /></label>
                  <label>Fraktbolag<input name="carrier" maxLength={100} defaultValue={tracking.carrier} className="mt-1 w-full rounded-lg border p-2" /></label>
                  <button type="submit" className="rounded-full bg-[#F26B1D] px-5 py-3 font-bold">{shipping.status === "shipped" ? "Försök skicka fraktmejlet igen" : "Markera som skickad"}</button>
                </form>
              )}
              {sent?.sent_at && <p className="text-sm">Fraktmejlet har lämnats till mejltjänsten.</p>}
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
