import { localizedPath } from "@/i18n/paths";
import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { guestSessionHash, readGuestOrders, type GuestOrder } from "@/lib/guest-orders";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/i18n/get-dictionary";
import { signOutOfOrders } from "./actions";
import LegacyOrders from "./legacy-orders";
import { OrderBrand, orderPortalClassName } from "./order-brand";
import { OrderLogin } from "./order-login";
import styles from "./orders.module.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "en" ? "My orders | ScrapeRite" : "Mina order | Skraparätt",
    referrer: "no-referrer",
    robots: { index: false, follow: false },
  };
}

export default async function OrdersPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ state?: string; page?: string }>;
}) {
  const params = await routeParams;
  const searchParams = await routeSearchParams;
  const lang = params.lang === "en" ? "en" : "sv";
  const sv = lang === "sv";
  const path = localizedPath(lang, "/orders");
  const state = searchParams.state;
  const sessionHash = await guestSessionHash();
  const { data: session, error } = sessionHash
    ? await getSupabaseAdmin().from("guest_order_sessions").select("email")
      .eq("token_hash", sessionHash).gt("expires_at", new Date().toISOString()).maybeSingle()
    : { data: null, error: null };

  if (error) return <OrderLogin lang={lang} state="unavailable" />;
  if (!session || !sessionHash) {
    if (!state) {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) return <LegacyOrders />;
    }
    return <OrderLogin lang={lang} state={state} />;
  }

  const page = /^\d{1,6}$/.test(searchParams.page ?? "") ? Math.max(1, Number(searchParams.page)) : 1;
  const orders = await readGuestOrders(sessionHash, undefined, (page - 1) * 30).catch(() => null);
  const dict = (await getDictionary(lang)).orders;
  const [latest, ...previous] = orders?.slice(0, 30) ?? [];
  const locale = sv ? "sv-SE" : "en-GB";
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Stockholm" });
  const money = (amount: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount / 100);
  const statusLabels: Record<string, string> = dict.statuses;
  const status = (order: GuestOrder) => (
    <span className={styles.status} data-status={order.status}>{statusLabels[order.status] ?? dict.status}</span>
  );
  const receipt = (order: GuestOrder, prominent = false) =>
    (order.payment_status === "paid" || order.payment_status === "refunded") && (
      <a className={prominent ? styles.outline : undefined} href={`${path}/receipt/${order.id}`}>
        {prominent && <ReceiptText aria-hidden="true" size={18} />}
        {prominent ? (sv ? "Öppna kvitto i Stripe" : "Open Stripe receipt") : (sv ? "Kvitto" : "Receipt")}
      </a>
    );

  return (
    <section className={orderPortalClassName} data-order-portal>
      <header className={styles.orderHeader}>
        <div>
          <OrderBrand lang={lang} />
          <form action={signOutOfOrders.bind(null, lang, undefined)}>
            <span>{sv ? "Inloggad som" : "Signed in as"} <strong>{session.email}</strong></span>
            <button type="submit" className={styles.outline}>{sv ? "Logga ut" : "Sign out"}</button>
          </form>
        </div>
      </header>
      <div className={styles.orderBody}>
        <div className={styles.heading}>
          <div>
            <h1>{sv ? "Mina order" : "My orders"}</h1>
            <p>{sv
              ? "Dina köp gjorda med den här e-postadressen. Du kan ladda ner eller skriva ut dina kvitton i Stripe."
              : "Purchases made with this email address. Download or print your receipts in Stripe."}</p>
          </div>
          <Link className={styles.primary} href={localizedPath(lang)}>{sv ? "Handla igen" : "Shop again"}</Link>
        </div>
        {state === "receipt" && <p role="alert" className={styles.notice}>{sv
          ? "Kvittot gick inte att öppna. Försök igen om en stund."
          : "The receipt couldn’t be opened. Please try again in a moment."}</p>}
        {state === "signout" && <p role="alert" className={styles.notice}>{sv
          ? "Det gick inte att logga ut. Försök igen."
          : "We couldn’t sign you out. Please try again."}</p>}
        {!orders && <p role="alert" className={styles.notice}>{sv
          ? "Dina order kunde inte hämtas. Försök igen om en stund."
          : "We couldn’t load your orders. Please try again in a moment."}</p>}
        {orders && !latest && (
          <p className={styles.notice}>{page === 1 ? dict.empty : (sv ? "Det finns inga fler order." : "No more orders.")}</p>
        )}
        {latest && page === 1 && (
          <article className={styles.latest}>
            <div className={styles.orderDetails}>
              <dl>
                <div><dt>Order</dt><dd>#{latest.reference}</dd></div>
                <div><dt>{dict.date}</dt><dd>{date.format(new Date(latest.created_at))}</dd></div>
                <div><dt>{dict.total}</dt><dd>{money(latest.total, latest.currency)}</dd></div>
              </dl>
              {status(latest)}
            </div>
            <ul className={styles.items}>
              {latest.items.map((item, index) => (
                <li key={index}>
                  <div><strong>{item.name}</strong><span>{item.quantity} {sv ? "st" : "pcs"}</span></div>
                  <strong>{money(item.total, latest.currency)}</strong>
                </li>
              ))}
            </ul>
            <div className={styles.orderActions}>
              {latest.tracking_number && <span>{sv ? "Spårningsnummer" : "Tracking number"} <strong>{latest.tracking_number}</strong></span>}
              {receipt(latest, true)}
            </div>
          </article>
        )}
        {latest && (previous.length > 0 || page > 1) && (
          <section className={styles.history}>
            <h2>{sv ? "Tidigare order" : "Past orders"}</h2>
            <div className={styles.orderTable} tabIndex={0} role="region" aria-label={sv ? "Tidigare order" : "Past orders"}>
              <table>
                <thead><tr>
                  <th scope="col">Order</th><th scope="col">{dict.date}</th>
                  <th scope="col">{sv ? "Produkter" : "Products"}</th><th scope="col">{dict.total}</th>
                  <th scope="col">{dict.status}</th><th scope="col"><span className="sr-only">{sv ? "Kvitto" : "Receipt"}</span></th>
                </tr></thead>
                <tbody>
                  {(page === 1 ? previous : [latest, ...previous]).map((order) => (
                    <tr key={order.id}>
                      <th scope="row">#{order.reference}</th>
                      <td>{date.format(new Date(order.created_at))}</td>
                      <td>{order.items.map((item) => item.name).join(", ")}</td>
                      <td>{money(order.total, order.currency)}</td>
                      <td>{status(order)}</td>
                      <td>{receipt(order)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {orders && (orders.length > 30 || page > 1) && (
          <nav className={styles.pagination} aria-label={sv ? "Ordersidor" : "Order pages"}>
            {page > 1 && <Link className={styles.outline} href={page === 2 ? path : `${path}?page=${page - 1}`}>{sv ? "Nyare order" : "Newer orders"}</Link>}
            {orders.length > 30 && <Link className={styles.outline} href={`${path}?page=${page + 1}`}>{sv ? "Äldre order" : "Older orders"}</Link>}
          </nav>
        )}
        {orders && <p className={styles.help}>{sv
          ? "Hittar du inte en order? Den kan vara gjord med en annan e-postadress."
          : "Missing an order? You may have placed it with a different email address."}</p>}
      </div>
    </section>
  );
}
