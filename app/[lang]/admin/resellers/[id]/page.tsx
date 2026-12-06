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
    <section className="grid gap-3" aria-labelledby="product-prices">
      <h2 className="text-xl font-bold" id="product-prices">Produktpriser</h2>
      <p className={styles.muted}>Fast pris gäller per säljförpackning vid alla antal. Procentrabatten räknas på återförsäljarens katalogpris. Vid mängdrabatt används den högsta procentsatsen.</p>
      {!productIds.length && <p>Det finns inga produkter i katalogen ännu.</p>}
      {productIds.map((product) => {
        const entry = descriptions.get(product);
        const prices = catalog.get(product) ?? [];
        const rule = productRules.get(product);
        const fixed = rule?.fixed_unit_amount_ex_vat ?? null;
        return <article id={product} key={product} className={`${panel} scroll-mt-6`}>
          <div className="break-words">
            <h3 className="font-bold">{productName(product)}</h3>
            {entry?.sku && <p className={styles.muted}>{entry.sku}</p>}
          </div>
          {prices.length ? <ul className={`${styles.muted} grid gap-1 break-words`}>
            {prices.map((price) => <li key={price.package_sku}>
              Katalogpris{prices.length > 1 ? ` (${price.package_sku})` : ""} · {formatCurrency(price.base_unit_amount_ex_vat / 100)} exkl. moms
            </li>)}
          </ul> : <p className={styles.muted}>Återförsäljarpris saknas. {entry && <Link className="underline"
            href={localizedPath(lang, `/admin/pricing?product=${product}&tab=priser#catalog-prices`)}>Ange katalogpris</Link>}</p>}
          {status && query.product === product && <p role={query.state === "saved" ? "status" : "alert"} className="rounded-xl bg-[#FFF3E8] p-3">{status}</p>}
          {(prices.length > 0 || rule) && <ProductPriceForm key={`${product}:${fixed}:${rule?.discount_bps}`}
            save={saveResellerProductPrice.bind(null, lang, id, product)} inCatalog={prices.length > 0}
            initialMode={fixed !== null ? "fixed" : rule ? "percent" : "default"} initialAmount={fixed ?? rule?.discount_bps ?? null} />}
        </article>;
      })}
    </section>
  </section>;
}
