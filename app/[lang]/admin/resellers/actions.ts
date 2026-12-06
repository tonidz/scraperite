"use server";

import { notFound, redirect } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { hundredths } from "@/lib/price-input";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const productIdPattern = /^prod_[a-zA-Z0-9_]{1,128}$/;
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function saveResellerProductPrice(lang: string, id: string, product: string, form: FormData) {
  if (!await getStaffUser() || !uuidPattern.test(id) || !productIdPattern.test(product)) notFound();
  const database = getSupabaseAdmin();
  const path = localizedPath(lang, `/admin/resellers/${id}`);
  const result = (state: string) => `${path}?product=${product}&state=${state}#${product}`;

  const percentField = form.get("percent");
  const fixedField = form.get("fixed");
  if (typeof percentField !== "string" || typeof fixedField !== "string") redirect(result("input"));

  const percentText = percentField.trim();
  const fixedText = fixedField.trim();
  if (percentText && fixedText) redirect(result("both"));
  const discount = percentText ? hundredths(percentText) : 0;
  const fixed = fixedText ? hundredths(fixedText) : null;
  if (discount === null || discount > 10000 || (fixedText && fixed === null)) redirect(result("input"));

  const { data: account, error: accountError } = await database.from("reseller_applications")
    .select("id,price_level").eq("id", id).eq("status", "approved").maybeSingle();
  if (accountError) redirect(result("error"));
  if (!account) notFound();

  const rules = database.from("reseller_discount_rules");
  if (!percentText && !fixedText) {
    const { error } = await rules.delete().eq("application_id", id).eq("stripe_product_id", product).eq("min_quantity", 1);
    redirect(result(error ? "error" : "saved"));
  }

  const { data: price, error: priceError } = await database.rpc("reseller_catalog_for_account", {
    p_account_id: null, p_price_level: account.price_level,
  }).eq("stripe_product_id", product).limit(1).maybeSingle();
  if (priceError) redirect(result("error"));
  if (!price) redirect(result("catalog"));

  const { error } = await rules.upsert({
    application_id: id,
    stripe_product_id: product,
    min_quantity: 1,
    discount_bps: discount,
    fixed_unit_amount_ex_vat: fixed,
  }, { onConflict: "application_id,stripe_product_id,min_quantity" });

  redirect(result(error ? "error" : "saved"));
}
