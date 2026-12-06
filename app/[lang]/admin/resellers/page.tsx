import Link from "next/link";
import { notFound } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { addResellerApplication, reviewReseller } from "../../resellers/actions";
import styles from "../admin.module.css";

const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeZone: "Europe/Stockholm" });
const fields = [
  ["company_name", "Företag"], ["registration_number", "Organisationsnummer"], ["contact_name", "Kontaktperson"],
  ["phone", "Telefon"], ["email", "E-post"], ["business_type", "Verksamhet"], ["shipping_address", "Leveransadress"],
] as const;

export default async function ResellerReview({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string; state?: string }>;
}) {
  const [{ lang: routeLang }, query] = await Promise.all([params, searchParams]);
  if (!await getStaffUser()) notFound();
  const lang = routeLang === "en" ? "en" : "sv";
  const path = localizedPath(lang, "/admin/resellers");
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const selection = "id,company_name,email,status,price_level,invoice_enabled,contact_name,phone,registration_number,business_type,website,shipping_address,message,created_at";
  const database = getSupabaseAdmin();
  const { data, error } = await database.from("reseller_applications").select(selection).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Could not read reseller applications");
  const accounts = (data ?? []).filter(row => [row.company_name, row.email, row.contact_name, row.registration_number]
    .some(value => value?.toLowerCase().includes(search.toLowerCase())));
  const pending = accounts.filter(row => row.status === "pending");
  const approved = accounts.filter(row => row.status === "approved");
  const rejected = accounts.filter(row => row.status === "rejected");

  return <section className={styles.page}>
    <header className={styles.header}>
      <div><h1>Återförsäljare</h1><p>Granska ansökningar, sätt prisnivå och följ upp era återförsäljare.</p></div>
      <form action={path} className={styles.search}>
        <input type="search" name="q" defaultValue={search} aria-label="Sök återförsäljare" placeholder="Sök kund eller företag…" />
      </form>
    </header>
    {query.state && <p role="status" className={styles.badge}>{query.state === "duplicate" ? "E-postadressen finns redan."
      : query.state === "input" ? "Kontrollera uppgifterna i formuläret." : "Ändringen kunde inte sparas."}</p>}
    <details className={styles.panel}>
      <summary className="cursor-pointer font-semibold">+ Lägg till manuellt</summary>
      <form action={addResellerApplication.bind(null, lang)} className="mt-4 grid gap-3 sm:grid-cols-2">
        {fields.map(([name, label]) => <label key={name} className="grid gap-1 text-sm">{label}
          <input name={name} type={name === "email" ? "email" : name === "phone" ? "tel" : "text"} required maxLength={name === "email" ? 254 : 260} className="rounded-lg border p-2" />
        </label>)}
        <button type="submit" className={`${styles.pill} w-fit self-end`}>Spara ansökan</button>
      </form>
    </details>
    <section>
      <div className={styles.panelHead}><h2 className="font-bold">Nya ansökningar <span className={styles.badge}>{pending.length}</span></h2></div>
      {pending.length ? <div className={styles.applicationGrid}>{pending.map(row => <article id={row.id} key={row.id} className={`${styles.panel} ${styles.application}`}>
        <div className="flex flex-wrap justify-between gap-2"><h3 className="text-lg font-bold">{row.company_name}</h3>
          <time className={styles.muted} dateTime={row.created_at}>{date.format(new Date(row.created_at))}</time></div>
        <p className={styles.muted}>Org.nr {row.registration_number} · {row.business_type}</p>
        <div><strong>{row.contact_name}</strong><p>{row.email} · {row.phone}</p><p>{row.shipping_address}</p></div>
        {row.website && <p className="break-all">{row.website}</p>}{row.message && <p className="break-words">{row.message}</p>}
        <form action={reviewReseller.bind(null, lang, row.id)} className="grid gap-3 border-t pt-3">
          <label className="flex flex-wrap items-center gap-2">Prisnivå <select name="price_level" className="rounded-lg border px-2 py-1" defaultValue="standard">
            <option value="standard">Standard</option><option value="A">A</option><option value="B">B</option><option value="C">C</option>
          </select></label>
          <label><input name="invoice" type="checkbox" /> Tillåt fakturaorder</label>
          <div className={styles.controls}>
            <button name="decision" value="approved" className="rounded-full brand-button px-4 py-2 font-bold">Godkänn</button>
            <button name="decision" value="rejected" className={styles.pill}>Avslå</button>
          </div>
        </form>
      </article>)}</div> : <p className={styles.muted}>Inga väntande ansökningar.</p>}
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHead}><h2>Godkända återförsäljare</h2></div>
      <div className={styles.tableWrap}><table className={`${styles.table} !min-w-0`}>
        <thead><tr>{["Företag", "Org.nr", "Kontakt", "Prisnivå", "Betalning"].map((label, index) => <th scope="col" key={label} className={index > 0 ? "hidden xl:table-cell" : undefined}>{label}</th>)}</tr></thead>
        <tbody>{approved.length ? approved.map(row => <tr id={row.id} key={row.id}>
          <td>
            <Link href={`${path}/${row.id}`} className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4">
              {row.company_name}<span aria-hidden="true">›</span>
            </Link>
            <p className={`${styles.muted} break-all xl:hidden`}>{row.contact_name} · {row.email}</p>
          </td>
          <td className="hidden xl:table-cell">{row.registration_number}</td><td className="hidden break-all xl:table-cell">{row.contact_name}<br />{row.email}</td>
          <td className="hidden xl:table-cell"><span className={styles.badge}>{row.price_level === "standard" ? "Standard" : row.price_level}</span></td>
          <td className="hidden xl:table-cell">{row.invoice_enabled ? "Faktura" : "Faktura ej aktiverad"}</td>
        </tr>) : <tr><td colSpan={5} className={styles.muted}>Inga godkända återförsäljare att visa.</td></tr>}</tbody>
      </table></div>
    </section>
    {rejected.length > 0 && <details className={styles.panel}><summary className="cursor-pointer font-semibold">Avslagna ansökningar ({rejected.length})</summary>
      <ul className="mt-3 grid gap-2">{rejected.map(row => <li key={row.id} id={row.id}>{row.company_name} · {row.email}</li>)}</ul>
    </details>}
  </section>;
}
