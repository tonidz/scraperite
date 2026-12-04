import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { PrintOrder } from "../admin-nav";
import styles from "../admin.module.css";
import { shipOrder } from "./actions";

type ListOrder = {
  id: string; channel: "b2b" | "b2c"; customer: string | null; customer_email: string;
  amount: number; currency: string; status: string; payment_status: string; reference: string; created_at: string;
};
const statuses: Record<string, string> = { received: "Ny", processing: "Packas", shipped: "Skickad", cancelled: "Avbruten" };
const payments: Record<string, string> = { paid: "Betald", pending: "Väntar", failed: "Misslyckad", invoice: "Faktura", refunded: "Återbetald" };
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Stockholm" });

function csvCell(value: string) {
  const clean = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + clean.replaceAll('"', '""') + '"';
}

function csvExport(orders: ListOrder[]) {
  const header = ["Order", "Kund", "E-post", "Typ", "Summa", "Valuta", "Status", "Betalning", "Tid"];
  const rows = orders.map(row => [row.reference, row.customer ?? "", row.customer_email, row.channel.toUpperCase(),
    (row.amount / 100).toFixed(2), row.currency.toUpperCase(), statuses[row.status] ?? row.status,
    payments[row.payment_status] ?? row.payment_status, date.format(new Date(row.created_at))]);
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\r\n"));
}

function shippingAddress(value: unknown) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  return [record.line1, record.line2, [record.postal_code, record.city].filter(Boolean).join(" "), record.country]
    .filter(part => typeof part === "string" && part).join(", ");
}

export default async function BackOfficeOrders({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ order?: string; channel?: string; status?: string; q?: string; state?: string }>;
}) {
  const [{ lang: routeLang }, query] = await Promise.all([params, searchParams]);
  if (!await getStaffUser()) notFound();
  const lang = routeLang === "en" ? "en" : "sv";
  const path = localizedPath(lang, "/admin/orders");
  const supabase = getSupabaseAdmin();
  const channel = query.channel === "b2b" || query.channel === "b2c" ? query.channel : "all";
  const status = typeof query.status === "string" && Object.hasOwn(statuses, query.status) ? query.status : "";
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const selectedId = typeof query.order === "string" && uuid.test(query.order) ? query.order : null;
  const [list, consumer, reseller] = await Promise.all([
    supabase.rpc("read_admin_order_list", { p_channel: channel, p_status: status || null, p_search: search }),
    selectedId && channel !== "b2b" ? supabase.from("orders")
      .select("id,customer_name,customer_email,items,status,payment_status,total,currency,created_at,stripe_session_id,shipping_address,metadata,updated_at")
      .eq("id", selectedId).maybeSingle() : null,
    selectedId && channel !== "b2c" ? supabase.from("reseller_orders")
      .select("id,company_name,customer_email,total_ex_vat,status,lines,created_at,purchase_order,shipping_address")
      .eq("id", selectedId).maybeSingle() : null,
  ]);
  if (list.error || consumer?.error || reseller?.error) throw new Error("Could not read the orders");
  const orders = (list.data ?? []) as ListOrder[];
  const shipping = consumer?.data;
  const wholesale = reseller?.data;
  const order = shipping ?? wholesale;
  const reference = shipping ? shipping.stripe_session_id.slice(-8) : wholesale?.id.slice(0, 8);
  const tracking = shipping?.metadata ?? {};
  const { data: sent } = shipping ? await supabase.from("checkout_notifications").select("sent_at")
    .eq("order_id", shipping.id).eq("recipient", "shipping").maybeSingle() : { data: null };
  const money = (amount: number, currency = "SEK") => new Intl.NumberFormat("sv-SE", { style: "currency", currency }).format(amount / 100);
  const address = shippingAddress(order?.shipping_address);
  const href = (next: Record<string, string>) => {
    const values = new URLSearchParams({ ...(channel !== "all" ? { channel } : {}), ...(status ? { status } : {}), ...(search ? { q: search } : {}), ...next });
    for (const [key, value] of Array.from(values.entries())) if (!value || (key === "channel" && value === "all")) values.delete(key);
    return values.size ? `${path}?${values}` : path;
  };

  return <section className={styles.page}>
    <header className={styles.header} data-order-no-print>
      <div><h1>Order</h1><p>Order från webbshop och återförsäljare. Betalstatus för privatorder hämtas från Stripe.</p></div>
      <div className={styles.controls}>
        <form action={path} className={styles.search}>
          {channel !== "all" && <input type="hidden" name="channel" value={channel} />}
          {status && <input type="hidden" name="status" value={status} />}
          <input type="search" name="q" defaultValue={search} aria-label="Sök order, kund, företag" placeholder="Sök order, kund, företag…" />
        </form>
        {orders.length > 0 && <a className={styles.pill} download="scraperite-order.csv" href={csvExport(orders)}>Exportera CSV</a>}
      </div>
    </header>
    {query.state && <p role="status" className={styles.badge} data-order-no-print>{query.state === "mail_pending"
      ? "Ordern är skickad. Fraktmejlet väntar på att kunna skickas."
      : query.state === "tracking" ? "Kontrollera spårningsnumret och länken till paketet." : "Ordern kunde inte markeras som skickad."}</p>}
    <div className={styles.columns}>
      <section className={`${styles.panel} ${styles.primary}`} data-order-no-print>
        <div className={styles.panelHead}>
          <div className={styles.controls} aria-label="Orderkanal">
            {[["all", "Alla"], ["b2c", "Privatkund"], ["b2b", "Återförsäljare"]].map(([value, label]) => <Link key={value}
              href={href({ channel: value, status: "" })} className={styles.pill} aria-current={value === channel ? "true" : undefined}>{label}</Link>)}
          </div>
          <div className={styles.controls} aria-label="Orderstatus">
            {[["", "Alla statusar"], ...Object.entries(statuses)].map(([value, label]) => <Link key={value}
              href={href({ status: value })} className={`text-sm ${status === value ? "font-bold underline" : ""}`}>{label}</Link>)}
          </div>
        </div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr>{["Order", "Kund", "Typ", "Summa", "Status", "Betalning"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{orders.length ? orders.map(row => <tr key={row.id} data-selected={order?.id === row.id}>
            <td><Link className="font-bold" href={href({ order: row.id })}>#{row.reference.toUpperCase()}</Link></td>
            <td>{row.customer || row.customer_email}</td><td>{row.channel === "b2b" ? "ÅF" : "B2C"}</td><td>{money(row.amount, row.currency)}</td>
            <td><span className={styles.badge}>{statuses[row.status] ?? row.status}</span></td><td>{payments[row.payment_status] ?? row.payment_status}</td>
          </tr>) : <tr><td colSpan={6} className={styles.muted}>Inga order matchar filtret.</td></tr>}</tbody>
        </table></div>
      </section>
      {order && <article className={`${styles.panel} ${styles.secondary} space-y-4`} data-order-print>
        <div className={styles.panelHead}>
          <h2>Order #{reference?.toUpperCase()}</h2>
          <Link className="text-sm font-semibold" href={href({ order: "" })} data-order-no-print>Stäng</Link>
        </div>
        <div><strong>{shipping?.customer_name ?? wholesale?.company_name ?? order.customer_email}</strong><p className={styles.muted}>{order.customer_email}</p>
          {address && <p className="text-sm">{address}</p>}
          {wholesale?.purchase_order && <p className="text-sm">Er referens: {wholesale.purchase_order}</p>}
        </div>
        <p>Betalstatus <span className={styles.badge}>{shipping ? payments[shipping.payment_status] ?? shipping.payment_status : "Faktura"}</span></p>
        <h3 className="font-bold">Varor</h3>
        <ul className="divide-y border-y">{(shipping?.items ?? wholesale?.lines ?? []).map((item: { name?: string; sku?: string; quantity: number }, index: number) =>
          <li key={index} className="py-2 text-sm">{item.quantity} × {item.name ?? item.sku}</li>)}</ul>
        <strong>{shipping ? money(shipping.total, shipping.currency) : "Varuvärde " + money(wholesale?.total_ex_vat ?? 0) + " exkl. moms"}</strong>
        {wholesale && <p className={styles.muted}>Frakt läggs på fakturan.</p>}
        <div data-order-no-print><PrintOrder /></div>
        {shipping && ((shipping.status === "processing" && shipping.payment_status === "paid") || (shipping.status === "shipped" && tracking.tracking_number && !sent?.sent_at)) && (
          <form action={shipOrder.bind(null, lang, shipping.id)} className="grid gap-3 border-t pt-4" data-order-no-print>
            <label>Spårningsnummer<input name="tracking_number" maxLength={100} required defaultValue={tracking.tracking_number} className="mt-1 w-full rounded-lg border p-2" /></label>
            <label>Spårningslänk<input name="tracking_url" type="url" defaultValue={tracking.tracking_url} className="mt-1 w-full rounded-lg border p-2" /></label>
            <label>Fraktbolag<input name="carrier" maxLength={100} defaultValue={tracking.carrier} className="mt-1 w-full rounded-lg border p-2" /></label>
            <button type="submit" className="rounded-full brand-button px-5 py-3 font-bold">{shipping.status === "shipped" ? "Försök skicka fraktmejlet igen" : "Markera som skickad"}</button>
          </form>
        )}
        <div className="border-t pt-3" data-order-no-print><h3 className="font-bold">Händelselogg</h3>
          <ul className={styles.muted}><li>Order skapad {date.format(new Date(order.created_at))}</li>
            {shipping?.status === "shipped" && <li>Markerad som skickad {date.format(new Date(shipping.updated_at))}</li>}
            {sent?.sent_at && <li>Fraktmejlet lämnades till mejltjänsten {date.format(new Date(sent.sent_at))}</li>}
          </ul>
        </div>
      </article>}
    </div>
  </section>;
}
