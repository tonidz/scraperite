import { localizedPath } from "@/i18n/paths";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const pageSize = 25;
const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeZone: "Europe/Stockholm" });
type Customer = {
  customer_key: string; name: string | null; email: string; registration_number: string | null;
  order_count: number; last_order_at: string | null; last_order_id: string | null;
};

export default async function CustomersPage({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ channel?: string; q?: string; page?: string }>;
}) {
  const { lang } = await routeParams;
  const searchParams = await routeSearchParams;
  if (!await getStaffUser()) notFound();
  const channel = searchParams.channel === "b2b" ? "b2b" : "b2c";
  const q = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 120) : "";
  const page = typeof searchParams.page === "string" && /^[1-9]\d{0,5}$/.test(searchParams.page) ? Number(searchParams.page) : 1;
  const root = localizedPath(lang, "/admin");
  const { data, error } = await getSupabaseAdmin().rpc("read_admin_customers", {
    p_channel: channel, p_search: q, p_offset: (page - 1) * pageSize,
  });
  if (error || !data) throw new Error("Could not read the customer list");
  const customers = data as Customer[];
  const pageHref = (number: number) => `?${new URLSearchParams({ channel, q, page: String(number) })}`;

  return <section className="mx-auto max-w-[1160px] space-y-6 p-5 py-10 sm:px-8">
    <h1 className="text-4xl font-extrabold">Kunder</h1>
    <nav aria-label="Kundtyp" className="flex gap-4">
      <Link href="?channel=b2c" aria-current={channel === "b2c" ? "page" : undefined} className="aria-[current=page]:underline">Privatkunder</Link>
      <Link href="?channel=b2b" aria-current={channel === "b2b" ? "page" : undefined} className="aria-[current=page]:underline">Återförsäljare</Link>
    </nav>
    <form className="flex items-end gap-3" action={`${root}/customers`} method="get">
      <input type="hidden" name="channel" value={channel} />
      <label className="grow sm:max-w-sm">Sök kund
        <input type="search" name="q" defaultValue={q} maxLength={120} className="mt-1 block w-full rounded-lg border px-3 py-2"
          placeholder={channel === "b2b" ? "Företag, e-post eller org.nr" : "Namn eller e-post"} />
      </label>
      <button className="rounded-full brand-button px-4 py-2 font-semibold">Sök</button>
    </form>
    <div className="overflow-x-auto rounded-2xl border border-[#ECE4DB] bg-white">
      {customers.length === 0 ? <p className="p-5">Inga kunder att visa.</p> : <table className="w-full text-left text-sm">
        <thead className="border-b"><tr>
          <th scope="col" className="p-3">{channel === "b2b" ? "Företag" : "Kund"}</th>
          <th scope="col" className="p-3">E-post</th>
          <th scope="col" className="p-3">Order</th>
          <th scope="col" className="p-3">Senaste order</th>
        </tr></thead>
        <tbody className="divide-y">{customers.slice(0, pageSize).map((customer) => <tr key={customer.customer_key}>
          <th scope="row" className="p-3 font-semibold">{customer.name || "Privatkund"}
            {customer.registration_number && <small className="block font-normal">{customer.registration_number}</small>}
          </th>
          <td className="break-all p-3">{customer.email}</td>
          <td className="p-3">{customer.order_count}</td>
          <td className="whitespace-nowrap p-3">{customer.last_order_at && customer.last_order_id
            ? <Link className="underline" href={`${root}/orders?order=${customer.last_order_id}${channel === "b2b" ? "&channel=b2b" : ""}`}>{date.format(new Date(customer.last_order_at))}</Link>
            : "–"}</td>
        </tr>)}</tbody>
      </table>}
    </div>
    {(page > 1 || customers.length > pageSize) && <nav aria-label="Sidor" className="flex gap-5">
      {page > 1 && <Link className="underline" href={pageHref(page - 1)}>Föregående</Link>}
      <span>Sida {page}</span>
      {customers.length > pageSize && <Link className="underline" href={pageHref(page + 1)}>Nästa</Link>}
    </nav>}
  </section>;
}
