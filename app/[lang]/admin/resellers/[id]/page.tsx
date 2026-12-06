import Link from "next/link";
import { notFound } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { getStaffUser, type ResellerPrice } from "@/lib/resellers";
import { listShopProducts } from "@/lib/shop-catalog";
import { formatCurrency } from "@/lib/stripe/config";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import styles from "../../admin.module.css";
import { panel, productSku } from "../../pricing/product-controls";
import { saveResellerProductPrice } from "../actions";
import { ProductPriceForm } from "./product-price-form";

const messages: Record<string, string> = {
  saved: "Prissättningen är sparad.",
  both: "Fyll i ett av prisfälten.",
  input: "Ange ett giltigt pris eller en rabatt mellan 0 och 100 procent.",
  catalog: "Produkten behöver ett aktivt återförsäljarpris för företagets prisnivå.",
  error: "Prissättningen kunde inte sparas. Försök igen.",
};

export default async function ResellerDetail({ params, searchParams }: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<{ state?: string; product?: string }>;
}) {
  const { lang, id } = await params;
  if (!await getStaffUser() || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) notFound();
  const query = await searchParams;
  const database = getSupabaseAdmin();
  const { data: account, error } = await database.from("reseller_applications")
    .select("company_name,registration_number,contact_name,email,phone,shipping_address,price_level,invoice_enabled")
    .eq("id", id).eq("status", "approved").maybeSingle();
  if (error) throw new Error("Could not read the reseller");
  if (!account) notFound();

  const [products, baseCatalog, rules] = await Promise.all([
    listShopProducts(true),
    database.rpc("reseller_catalog_for_account", { p_account_id: null, p_price_level: account.price_level }),
    database.from("reseller_discount_rules").select("stripe_product_id,discount_bps,fixed_unit_amount_ex_vat")
      .eq("application_id", id).eq("min_quantity", 1).not("stripe_product_id", "is", null),
  ]);
  if (baseCatalog.error || rules.error) throw new Error("Could not read reseller product prices");

  const catalog = new Map<string, ResellerPrice[]>();
  for (const price of (baseCatalog.data ?? []) as ResellerPrice[]) {
    const rows = catalog.get(price.stripe_product_id) ?? [];
    rows.push(price);
    catalog.set(price.stripe_product_id, rows);
  }
  const productRules = new Map<string, { discount_bps: number; fixed_unit_amount_ex_vat: number | null }>();
  for (const rule of rules.data ?? []) productRules.set(rule.stripe_product_id, rule);
  const descriptions = new Map(products.map((product) => [product.id, { name: product.name, sku: productSku(product) }]));
  const productName = (id: string) => descriptions.get(id)?.name ?? catalog.get(id)?.[0].package_sku ?? id;
  const productIds = Array.from(new Set([
    ...Array.from(descriptions.keys()), ...Array.from(catalog.keys()), ...Array.from(productRules.keys()),
  ])).sort((a, b) => productName(a).localeCompare(productName(b), "sv"));
  const status = query.state && Object.prototype.hasOwnProperty.call(messages, query.state) ? messages[query.state] : undefined;

  return <section className={styles.page}>
    <header className="grid gap-3">
      <Link href={localizedPath(lang, "/admin/resellers")} className="w-fit text-sm font-semibold underline underline-offset-4">← Återförsäljare</Link>
      <h1 className="break-words">{account.company_name}</h1>
    </header>
    <dl className={`${panel} !space-y-0 grid gap-4 break-words sm:grid-cols-2 lg:grid-cols-3`}>
      <div><dt className={styles.muted}>Organisationsnummer</dt><dd>{account.registration_number}</dd></div>
      <div><dt className={styles.muted}>Kontakt</dt><dd>{account.contact_name}<br />{account.email}<br />{account.phone}</dd></div>
      <div><dt className={styles.muted}>Leveransadress</dt><dd className="whitespace-pre-line">{account.shipping_address}</dd></div>
      <div><dt className={styles.muted}>Prisnivå</dt><dd>{account.price_level === "standard" ? "Standard" : account.price_level}</dd></div>
      <div><dt className={styles.muted}>Betalning</dt><dd>{account.invoice_enabled ? "Faktura" : "Faktura ej aktiverad"}</dd></div>
    </dl>
    <section className={panel} aria-labelledby="product-prices">
      <h2 className="text-xl font-bold" id="product-prices">Produktpriser</h2>
      <p className={styles.muted} id="product-price-help">
        Alla belopp är exkl. moms. Fyll i ett fält per produkt. Två tomma fält följer katalogpriset och företagets befintliga rabatter.
      </p>
      {productIds.length ? <table role="table" aria-labelledby="product-prices" aria-describedby="product-price-help"
        className={`${styles.table} block !min-w-0 sm:table`}>
        <thead role="rowgroup" className="sr-only sm:not-sr-only">
          <tr role="row">
            {["Produkt", "Katalogpris", "Rabatt (%)", "Fast pris (kr)", "Spara per produkt"].map((label, index) =>
              <th key={label} scope="col" role="columnheader" className="!px-3">
                <span className={index === 4 ? "sr-only" : undefined}>{label}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block sm:table-row-group">
          {productIds.map((product) => {
            const entry = descriptions.get(product);
            const prices = catalog.get(product) ?? [];
            const rule = productRules.get(product);
            const fixed = rule?.fixed_unit_amount_ex_vat ?? null;
            const percent = fixed === null ? rule?.discount_bps ?? null : null;
            const catalogPrice = prices.length ? <ul className={`${styles.muted} grid gap-1`}>
              {prices.map((price) => <li key={price.package_sku}>
                <span className="sm:hidden">Katalogpris </span>
                {formatCurrency(price.base_unit_amount_ex_vat / 100)}{prices.length > 1 ? ` · ${price.package_sku}` : ""}
              </li>)}
            </ul> : <p className={styles.muted}>{entry ? <Link className="underline"
              href={localizedPath(lang, `/admin/pricing?product=${product}&tab=priser#catalog-prices`)}>Ange katalogpris</Link>
              : "Återförsäljarpris saknas."}</p>;

            return <ProductPriceForm key={`${product}:${percent}:${fixed}`} productId={product}
              name={productName(product)} sku={entry?.sku} catalogPrice={catalogPrice}
              save={saveResellerProductPrice.bind(null, lang, id, product)} inCatalog={prices.length > 0}
              percent={percent} fixed={fixed} status={status && query.product === product
                ? { message: status, saved: query.state === "saved" } : undefined} />;
          })}
        </tbody>
      </table> : <p>Det finns inga produkter i katalogen ännu.</p>}
    </section>
  </section>;
}
