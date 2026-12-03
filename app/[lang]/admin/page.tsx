import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Overview = {
  retail: number; wholesale: number; order_count: number;
  daily: { day: string; retail: number; wholesale: number }[];
  recent: { id: string; created_at: string; customer: string | null; amount: number; channel: "b2c" | "b2b" }[];
  popular: { name: string; quantity: number }[];
  to_ship: number; reseller_received: number; applications: number; withdrawals: number; out_of_stock: number;
};

const money = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", maximumFractionDigits: 2 });
const formatMoney = (amount: number) => money.format(amount / 100);
const dayLabel = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" });
const panel = "rounded-2xl border border-[#ECE4DB] bg-white p-5";

export default async function AdminPage({ params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  if (!await getStaffUser()) notFound();
  const { data, error } = await getSupabaseAdmin().rpc("read_admin_overview");
  if (error || !data) throw new Error("Could not read the admin overview");
  const overview = data as Overview;
  const base = localizedPath(lang, "/admin");
  const peak = Math.max(1, ...overview.daily.flatMap(({ retail, wholesale }) => [retail, wholesale]));
  const tasks = [
    { label: "Betalda privatorder att skicka", count: overview.to_ship, href: "/orders" },
    { label: "Mottagna återförsäljarorder", count: overview.reseller_received, href: "/orders?channel=b2b" },
    { label: "Återförsäljaransökningar", count: overview.applications, href: "/resellers" },
    { label: "Öppna ångerärenden", count: overview.withdrawals, href: "/withdrawals" },
    { label: "Produkter som inte kan säljas från lager", count: overview.out_of_stock, href: "/pricing" },
  ];

  return <section className="mx-auto max-w-[1160px] space-y-6 p-5 py-10 sm:px-8">
    <h1 className="text-4xl font-extrabold">Översikt</h1>
    <p className="text-sm text-[#5E554D]">De senaste 14 kalenderdagarna, inklusive idag.</p>
    <dl className="grid gap-3 sm:grid-cols-3">
      <div className={panel}><dt>Betalda privatorder inkl. moms och frakt</dt><dd className="mt-1 text-2xl font-bold">{formatMoney(overview.retail)}</dd></div>
      <div className={panel}><dt>Återförsäljarorder exkl. moms och frakt</dt><dd className="mt-1 text-2xl font-bold">{formatMoney(overview.wholesale)}</dd></div>
      <div className={panel}><dt>Antal order i översikten</dt><dd className="mt-1 text-2xl font-bold">{overview.order_count}</dd></div>
    </dl>
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold">Ordervärde per dag</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b"><th scope="col" className="pb-2 pr-3">Datum</th><th scope="col" className="pb-2 pr-4">Privat</th><th scope="col" className="pb-2">Återförsäljare</th></tr></thead>
          <tbody>{overview.daily.map(({ day, retail, wholesale }) => <tr key={day} className="border-b border-[#ECE4DB]">
            <th scope="row" className="whitespace-nowrap py-1.5 pr-3 font-medium">{dayLabel.format(new Date(day))}</th>
            <td className="w-[36%] py-1.5 pr-4"><span>{formatMoney(retail)}</span><div aria-hidden="true" className="h-1 rounded bg-[#F26B1D]" style={{ width: `${100 * retail / peak}%` }} /></td>
            <td className="w-[36%] py-1.5"><span>{formatMoney(wholesale)}</span><div aria-hidden="true" className="h-1 rounded bg-[#1F1B17]" style={{ width: `${100 * wholesale / peak}%` }} /></td>
          </tr>)}</tbody>
        </table>
      </section>
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold">Att göra</h2>
        <ul className="divide-y">{tasks.map(({ href, label, count }) => <li key={href}>
          <Link href={base + href} className="flex items-center justify-between gap-3 py-2 hover:underline">{label}<strong>{count}</strong></Link>
        </li>)}</ul>
      </section>
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold">Senaste order</h2>
        {overview.recent.length === 0 && <p>Inga order under perioden.</p>}
        <ul className="divide-y">{overview.recent.map((order) => <li key={order.channel + order.id}>
          <Link className="flex flex-wrap justify-between gap-x-3 py-2 hover:underline" href={`${base}/orders?order=${order.id}${order.channel === "b2b" ? "&channel=b2b" : ""}`}>
            <span>{order.customer || "Privatkund"} · {order.channel === "b2b" ? "Återförsäljare" : "Privat"} · {dayLabel.format(new Date(order.created_at))}</span>
            <span>{formatMoney(order.amount)}</span>
          </Link>
        </li>)}</ul>
      </section>
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold">Mest beställda produkter</h2>
        {overview.popular.length === 0 && <p>Inga produkter beställda under perioden.</p>}
        <ul className="divide-y">{overview.popular.map(({ name, quantity }) => <li key={name} className="flex justify-between gap-3 py-2">
          <span>{name}</span><strong>{quantity} st</strong>
        </li>)}</ul>
      </section>
    </div>
  </section>;
}
