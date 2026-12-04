import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { withdrawalFields, type Withdrawal } from "@/lib/withdrawals";
import { reviewWithdrawal } from "./actions";

export const metadata = { robots: { index: false, follow: false } };

export default async function WithdrawalAdmin({ params: routeParams }: { params: Promise<{ lang: "sv" | "en" }> }) {
  const { lang } = await routeParams;
  if (!await getStaffUser()) notFound();
  const client = getSupabaseAdmin();
  const { data, error } = await client.from("withdrawal_requests").select(withdrawalFields)
    .order("handled_at", { nullsFirst: true }).order("received_at", { ascending: false }).limit(80);
  if (error) throw new Error("Could not read the withdrawals");
  const withdrawals = data as Withdrawal[];
  const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Stockholm" });

  return (
    <section className="mx-auto max-w-[1096px] space-y-6 p-6 text-[#1F1B17] lg:p-12">
      <h1 className="text-4xl font-extrabold">Ångerärenden</h1>
      {!withdrawals.length && <p>Inga ångerärenden ännu.</p>}
      {withdrawals.map((row) => {
        const pending = !row.admin_notified_at || (row.proof_method === "email" && !row.customer_notified_at);
        return <article id={row.id} key={row.id} className="space-y-2 rounded-2xl border border-[#ECE4DB] bg-white p-5">
          <h2 className="text-xl font-bold">#{row.id.slice(0, 8).toUpperCase()} · {row.order_reference}</h2>
          <p>{row.customer_name}{row.customer_email && <> · <a className="underline" href={`mailto:${row.customer_email}`}>{row.customer_email}</a></>}</p>
          <p className="whitespace-pre-line">{row.items}</p>
          <p>Mottaget {date.format(new Date(row.received_at))} · {row.handled_at ? "Hanterat" : "Öppet"}</p>
          {pending && <p>Mejlutskick väntar på bekräftelse.</p>}
          <form action={reviewWithdrawal.bind(null, lang, row.id)} className="flex flex-wrap gap-2 pt-2">
            {pending && <button className="rounded-full border px-4 py-2" name="action" value="notify">Försök skicka mejlet igen</button>}
            {!row.handled_at && <button className="rounded-full border px-4 py-2" name="action" value="handled">Markera som hanterat</button>}
          </form>
        </article>;
      })}
    </section>
  );
}
