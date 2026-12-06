import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import styles from "./admin.module.css";

type Day = { day: string; retail: number; wholesale: number };
type Overview = {
  retail: number; wholesale: number; order_count: number; retail_count: number;
  previous_total: number; previous_retail_average: number; oldest_application: string | null;
  daily: Day[];
  recent: { id: string; created_at: string; customer: string | null; amount: number; channel: "b2c" | "b2b"; status?: string; reference?: string | null }[];
  popular: { name: string; quantity: number }[];
  to_ship: number; reseller_received: number; applications: number; withdrawals: number; out_of_stock: number;
};

const money = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" });
const orderDate = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const formatMoney = (amount: number) => money.format(amount / 100);
const periods = [1, 7, 30] as const;
const orderStatuses: Record<string, string> = { processing: "Packas", shipped: "Skickad", received: "Ny", delivered: "Levererad", confirmed: "Bekräftad", completed: "Slutförd", pending: "Väntar", cancelled: "Avbruten" };

function comparison(current: number, previous: number) {
  if (!previous) return "Ingen jämförelsedata";
  const delta = Math.round((current / previous - 1) * 100);
  return `${delta > 0 ? "+" : ""}${delta} % mot förra perioden`;
}

function SalesChartGraphic({ daily, compact }: { daily: Day[]; compact?: boolean }) {
  const peak = Math.max(10000, ...daily.flatMap(({ retail, wholesale }) => [retail, wholesale]));
  const step = Math.ceil(peak / 40000) * 10000;
  const max = step * 4;
  const width = compact ? 320 : 760;
  const left = compact ? 49 : 52;
  const right = width - 8;
  const plotWidth = right - left;
  const column = plotWidth / Math.max(1, daily.length);
  const bar = Math.min(20, column * .34);
  const height = 190;
  const baseline = 208;
  const labelStep = Math.max(1, Math.ceil(daily.length / (compact ? 4 : 7)));

  return (
    <svg viewBox={`0 0 ${width} 240`} className={`${styles.chart} ${compact ? styles.chartCompact : styles.chartWide}`} role="img" aria-label="Försäljning per dag för privatkunder och återförsäljare">
      {[0, 1, 2, 3, 4].map(tick => {
        const y = baseline - tick * height / 4;
        return <g key={tick}>
          <line x1={left} x2={right} y1={y} y2={y} stroke="#ece4db" />
          <text x={left - 7} y={y + 4} textAnchor="end">{tick * step / 100000} tkr</text>
        </g>;
      })}
      {daily.map(({ day, retail, wholesale }, index) => {
        const x = left + column * (index + .5);
        const label = shortDate.format(new Date(day));
        return <g key={day}>
          <title>{`${label} · Privatkunder ${formatMoney(retail)} · Återförsäljare ${formatMoney(wholesale)}`}</title>
          {[retail, wholesale].map((amount, channel) => <rect key={channel} x={channel ? x + 1 : x - bar - 1} y={baseline - height * amount / max}
            width={bar} height={height * amount / max} rx="2" fill={channel ? "#1f1b17" : "#f26b1d"} />)}
          {index % labelStep === 0 && <text x={x} y="231" textAnchor="middle">{label}</text>}
        </g>;
      })}
    </svg>
  );
}

function SalesChart({ daily }: { daily: Day[] }) {
  return <>
    <SalesChartGraphic daily={daily} />
    <SalesChartGraphic daily={daily} compact />
    <div className="sr-only">
      <table>
        <caption>Försäljning per dag</caption>
        <thead><tr><th>Datum</th><th>Privatkunder</th><th>Återförsäljare</th></tr></thead>
        <tbody>{daily.map(day => <tr key={day.day}><th>{shortDate.format(new Date(day.day))}</th><td>{formatMoney(day.retail)}</td><td>{formatMoney(day.wholesale)}</td></tr>)}</tbody>
      </table>
    </div>
  </>;
}

export default async function AdminPage({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const [{ lang }, { period }] = await Promise.all([params, searchParams]);
  if (!await getStaffUser()) notFound();
  const requested = periods.find(value => String(value) === period) ?? 30;
  const { data, error } = await getSupabaseAdmin().rpc("read_admin_overview", { p_days: requested });
  if (error || !data) throw new Error("Could not read the admin overview");
  const overview = data as Overview;
  const base = localizedPath(lang, "/admin");
  const periodLabel = requested === 1 ? "idag" : `${requested} dagar`;
  const total = overview.retail + overview.wholesale;
  const average = overview.retail_count ? overview.retail / overview.retail_count : 0;
  const kpis = [
    { label: `Försäljning, ${periodLabel}`, value: formatMoney(total), detail: comparison(total, overview.previous_total) },
    { label: `Order, ${periodLabel}`, value: overview.order_count, detail: `B2C ${overview.retail_count} · ÅF ${overview.order_count - overview.retail_count}` },
    { label: "Snittorder B2C", value: formatMoney(average), detail: comparison(average, overview.previous_retail_average) },
    { label: "Väntande ÅF-ansökningar", value: overview.applications, detail: overview.oldest_application ? `Äldsta: ${shortDate.format(new Date(overview.oldest_application))}` : "Inga väntande ansökningar" },
  ];
  const tasks = [
    [overview.to_ship, "order att packa och skicka", "Betalda privatorder", "/orders?channel=b2c&status=processing"],
    [overview.applications, "ansökningar från återförsäljare", "Godkänn eller avslå", "/resellers"],
    [overview.reseller_received, "nya återförsäljarorder", "Väntar på hantering", "/orders?channel=b2b&status=received"],
    [overview.out_of_stock, "produkter utan säljbart lager", "Kontrollera lagret", "/pricing"],
    [overview.withdrawals, "öppna ångerärenden", "Väntar på hantering", "/withdrawals"],
  ] as const;
  const bestsellerMax = Math.max(1, ...overview.popular.map(item => item.quantity));

  return <section className={styles.page}>
    <header className={styles.header}>
      <div><h1>Översikt</h1><p>Så här går det just nu.</p></div>
      <div className={`${styles.controls} ${styles.dashboardControls}`}>
        <form action={base + "/orders"} className={styles.search}>
          <input type="search" name="q" aria-label="Sök order, kund, företag" placeholder="Sök order, kund, företag…" />
        </form>
        <nav className={styles.segment} aria-label="Period">
          {periods.map(value => <Link key={value} href={`${base}?period=${value}`} aria-current={value === requested ? "true" : undefined}
            scroll={false}>{value === 1 ? "Idag" : `${value} dagar`}</Link>)}
        </nav>
        <a className={styles.pill} href="https://dashboard.stripe.com/" target="_blank" rel="noreferrer">Öppna Stripe <ExternalLink size={14} className="ml-1" aria-hidden="true" /></a>
      </div>
    </header>
    <dl className={styles.kpis}>{kpis.map(({ label, value, detail }) => <div key={label} className={`${styles.panel} ${styles.kpi}`}>
      <dt>{label}</dt><dd>{value}</dd><dd>{detail}</dd>
    </div>)}</dl>
    <div className={styles.columns}>
      <section className={`${styles.panel} ${styles.primary} ${styles.chartPanel}`}>
        <div className={styles.panelHead}><h2>Försäljning per dag</h2><div className={styles.legend}>
          <span><i aria-hidden="true" className="bg-[#F26B1D]" />Privatkunder (B2C)</span><span><i aria-hidden="true" className="bg-[#1F1B17]" />Återförsäljare</span>
        </div></div>
        <SalesChart daily={overview.daily} />
        <p className={styles.muted}>Privatorder inkl. moms och frakt. Återförsäljare exkl. moms och frakt.</p>
      </section>
      <section className={`${styles.panel} ${styles.secondary}`}>
        <div className={styles.panelHead}><h2>Att göra</h2></div>
        <ul className={styles.rows}>{tasks.map(([count, label, detail, href]) => <li key={href}>
          <Link href={base + href}><span>{count} {label}<small>{detail}</small></span><ArrowRight size={16} aria-hidden="true" /></Link>
        </li>)}</ul>
      </section>
    </div>
    <div className={styles.columns}>
      <section className={`${styles.panel} ${styles.primary}`}>
        <div className={styles.panelHead}><h2 id="latest-orders-heading">Senaste order</h2><Link href={base + "/orders"} className="text-sm font-semibold">Alla order →</Link></div>
        <div className={styles.tableWrap} role="region" aria-labelledby="latest-orders-heading" tabIndex={0}><table className={styles.table}>
          <thead><tr>{["Order", "Kund", "Typ", "Summa", "Status", "Tid"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{overview.recent.length ? overview.recent.map(order => <tr key={order.channel + order.id}>
            <td><Link className="font-bold" href={`${base}/orders?order=${order.id}&channel=${order.channel}`}>#{(order.reference?.slice(-8) ?? order.id.slice(0, 8)).toUpperCase()}</Link></td>
            <td>{order.customer || "Privatkund"}</td><td>{order.channel === "b2b" ? "ÅF" : "B2C"}</td><td>{formatMoney(order.amount)}</td>
            <td>{order.status && <span className={styles.badge}>{orderStatuses[order.status] ?? order.status}</span>}</td><td>{orderDate.format(new Date(order.created_at))}</td>
          </tr>) : <tr><td colSpan={6} className={styles.muted}>Inga order under perioden.</td></tr>}</tbody>
        </table></div>
      </section>
      <section className={`${styles.panel} ${styles.secondary}`}>
        <div className={styles.panelHead}><h2>Mest sålda, {periodLabel}</h2></div>
        {overview.popular.length ? <ul className="grid gap-3">{overview.popular.map(({ name, quantity }) => <li key={name}>
          <div className="mb-1 flex justify-between gap-3 text-sm"><span>{name}</span><strong>{quantity} st</strong></div>
          <div className={styles.track} aria-hidden="true"><span style={{ width: `${100 * quantity / bestsellerMax}%` }} /></div>
        </li>)}</ul> : <p className={styles.muted}>Inga produkter beställda under perioden.</p>}
      </section>
    </div>
  </section>;
}
