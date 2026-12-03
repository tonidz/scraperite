import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { reviewReseller } from "../../resellers/actions";

export default async function ResellerReview({ params: routeParams }: { params: Promise<{ lang: "sv" | "en" }> }) {
  const { lang } = await routeParams;
  if (!await getStaffUser()) notFound();
  const { data, error } = await getSupabaseAdmin().from("reseller_applications")
    .select("id,company_name,email,status,price_level,invoice_enabled,contact_name,phone,registration_number,business_type,website,shipping_address,message")
    .order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Could not read reseller applications");

  return (
    <section className="min-h-screen bg-[#FBF8F4] px-5 py-10">
      <div className="mx-auto max-w-[1096px] space-y-6">
        <h1 className="text-4xl font-extrabold">Återförsäljare</h1>
        {data?.map((row) => (
          <article id={row.id} key={row.id} className="space-y-2 rounded-2xl border border-[#ECE4DB] bg-white p-5">
            <h2 className="text-xl font-bold">{row.company_name}</h2>
            <p>{row.contact_name} · {row.email} · {row.phone}</p>
            <p>{row.registration_number} · {row.business_type} · {row.shipping_address}</p>
            {row.website && <p>{row.website}</p>}{row.message && <p>{row.message}</p>}
            <p>{row.status === "pending" ? "Väntar på granskning" : row.status === "rejected" ? "Avslagen" :
              `Godkänd${row.price_level && row.price_level !== "standard" ? ` · Nivå ${row.price_level}` : ""}${row.invoice_enabled ? " · Faktura" : ""}`}</p>
            {row.status === "pending" && <form action={reviewReseller.bind(null, lang, row.id)} className="flex flex-wrap items-center gap-3 border-t pt-4">
              <label><input name="invoice" type="checkbox" /> Tillåt fakturaorder</label>
              <button name="decision" value="approved" className="rounded-full bg-[#F26B1D] px-4 py-2 font-bold">Godkänn</button>
              <button name="decision" value="rejected" className="rounded-full border px-4 py-2">Avslå</button>
            </form>}
          </article>
        ))}
        {!data?.length && <p>Inga ansökningar ännu.</p>}
      </div>
    </section>
  );
}
