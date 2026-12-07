"use server";

import { packageMeasurementFields, parsePackageMeasurement } from "@/lib/product-package-measurements";
import { hundredths } from "@/lib/price-input";
import { newProductId } from "@/i18n/product-slugs";
import { localizedPath } from "@/i18n/paths";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { productChapters, type ProductChapterId } from "@/lib/product-chapters";
import { isImageUrl, saveStorefrontImage } from "@/lib/storefront-media";
import type { ValidLocale } from "@/i18n/config";
import { readShopProduct } from "@/lib/shop-catalog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const productIdPattern = /^prod_[a-zA-Z0-9_]{1,128}$/;
const priceIdPattern = /^price_[a-zA-Z0-9_]{1,128}$/;
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function adminPath(lang: string, product = "") {
  const path = localizedPath(lang, "/admin/pricing");
  return productIdPattern.test(product) ? `${path}?product=${product}&` : `${path}?`;
}

async function staffClient() {
  if (!await getStaffUser()) notFound();
  return getSupabaseAdmin();
}

function refreshStorefront(productId?: string) {
  for (const locale of ["sv", "en"]) {
    revalidatePath(`/${locale}`);
    if (locale === "sv") revalidatePath("/");
    revalidatePath(`/${locale}/collections`);
    if (productId) {
      revalidatePath(`/${locale}/products/${productId}`);
      revalidatePath(localizedPath(locale, `/products/${productId}`));
    }
  }
}

export async function saveStock(lang: string, productId: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, productId) + "tab=lager&";
  const value = field(form, "stock");
  const expected = field(form, "expected_stock");
  if (!productIdPattern.test(productId) || !form.has("stock") || !form.has("expected_stock") ||
      [value, expected].some((amount) => amount !== "" && (!/^\d{1,10}$/.test(amount) || Number(amount) > 2147483647))) {
    redirect(`${path}state=stock_input`);
  }

  const update = client.from("storefront_products")
    .update({ stock_quantity: value === "" ? null : Number(value) }).eq("id", productId);
  const { data, error } = await (expected === "" ? update.is("stock_quantity", null) : update.eq("stock_quantity", Number(expected)))
    .select("id").maybeSingle();
  if (error?.code === "23514") redirect(`${path}state=stock_reserved`);
  if (error) redirect(`${path}state=error`);
  if (!data) redirect(`${path}state=stock_changed`);

  refreshStorefront(productId);
  redirect(`${path}state=saved`);
}

export async function saveProduct(lang: string, productId: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, productId) + (productId ? "tab=produkt&" : "product=new&tab=produkt&");
  const name = field(form, "name");
  const description = field(form, "description");
  const sku = field(form, "sku");
  const series = field(form, "series");
  const measurements: Record<string, string> = {};
  for (const [key] of packageMeasurementFields) {
    if (!form.has(key)) continue;
    const value = field(form, key);
    const amount = parsePackageMeasurement(value);
    if (value && amount === null) redirect(`${path}state=measurements`);
    measurements[key] = amount === null ? "" : String(amount);
  }

  const images = field(form, "images").split(/\r?\n/).map((image) => image.trim()).filter(Boolean);
  if (!name || name.length > 250 || description.length > 12000 || sku.length > 120 || series.length > 120 ||
      images.length > 8 || images.some((image) => !isImageUrl(image))) {
    redirect(`${path}state=input`);
  }

  const amount = productId ? null : hundredths(field(form, "amount"));
  const product = productIdPattern.test(productId) ? await readShopProduct(productId) : null;
  if (productId ? !product : amount === null) redirect(`${path}state=input`);

  const file = form.get("image_file");
  if (file && typeof file !== "string" && file.size > 0) {
    if (images.length >= 8) redirect(`${path}state=image_limit`);
    const url = await saveStorefrontImage(client, form, "image_url", "products", path.slice(0, -1));
    if (url) images.push(url);
  }

  if (!product) {
    const createProduct = (id: string) => client.rpc("create_storefront_product", {
      p_id: id,
      p_price_id: `price_shop_${randomUUID().replace(/-/g, "")}`,
      p_name: name,
      p_description: description || null,
      p_images: images,
      p_metadata: { sku, series, ...measurements },
      p_amount: amount,
    });
    const primaryId = newProductId(name);
    if (primaryId) {
      const { error } = await createProduct(primaryId);
      if (!error) redirect(`${adminPath(lang, primaryId)}tab=produkt&state=saved`);
      if (error.code !== "23505") redirect(`${path}state=error`);
    }
    const fallbackId = newProductId(name, randomUUID().slice(0, 8));
    if (!fallbackId) redirect(`${path}state=error`);
    const { error } = await createProduct(fallbackId);
    redirect(error ? `${path}state=error` : `${adminPath(lang, fallbackId)}tab=produkt&state=saved`);
  }

  const metadata = { ...product.metadata, sku, series, ...measurements };
  const { error } = await client.from("storefront_products").update({
    name, description: description || null, images, metadata, active: form.has("active"),
  }).eq("id", productId);
  if (error) redirect(`${path}state=error`);
  refreshStorefront(productId);
  redirect(`${path}state=saved`);
}

export async function saveProductChapter(
  lang: ValidLocale, productId: string, contentLang: ValidLocale, chapter: ProductChapterId, form: FormData,
) {
  const client = await staffClient();
  const base = localizedPath(lang, "/admin/pricing");
  if (!productIdPattern.test(productId) || !["sv", "en"].includes(contentLang) ||
      !productChapters.some(section => section.id === chapter)) redirect(`${base}?state=chapter_input#produkt`);

  const path = `${base}?product=${productId}&tab=innehall&contentLang=${contentLang}&chapter=${chapter}`;
  const heading = field(form, "heading");
  const body = field(form, "body");
  const imageAlt = field(form, "image_alt");
  if (heading.length > 160 || body.length > 12000 || imageAlt.length > 250 ||
      !["heading", "body", "image_alt", "image_url"].every(name => form.has(name))) {
    redirect(`${path}&state=chapter_input#produktavsnitt`);
  }

  if (!await readShopProduct(productId)) redirect(`${base}?state=chapter_input#produkt`);
  const imageUrl = await saveStorefrontImage(client, form, "image_url", "product-chapters", path);
  const { error } = await client.from("storefront_product_chapters").upsert({
    product_id: productId,
    lang: contentLang,
    chapter,
    heading: heading || null,
    body: body || null,
    image_url: imageUrl,
    image_alt: imageUrl && imageAlt ? imageAlt : null,
  }, { onConflict: "product_id,lang,chapter" });

  if (error) redirect(`${path}&state=error#produktavsnitt`);
  refreshStorefront(productId);
  revalidatePath(localizedPath(contentLang, `/products/${productId}`));
  redirect(`${path}&state=chapter_saved#produktavsnitt`);
}

export async function saveProductBrandSelection(lang: string, productId: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, productId) + "tab=innehall&";
  const brand = field(form, "brand_id");
  if (!productIdPattern.test(productId) || !form.has("brand_id") || (brand && !uuidPattern.test(brand))) {
    redirect(`${path}state=brand#produkt`);
  }

  const { data, error } = await client.from("storefront_products")
    .update({ brand_id: brand || null }).eq("id", productId).select("id").maybeSingle();
  if (error?.code === "23503") redirect(`${path}state=brand#produkt`);
  if (error || !data) redirect(`${path}state=error#produkt`);

  refreshStorefront(productId);
  redirect(`${path}state=brand_saved#produkt`);
}

export async function savePublicPrice(lang: string, productId: string, priceId: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, productId);
  const product = productIdPattern.test(productId) ? await readShopProduct(productId) : null;
  const pack = product?.packages.find((option) => option.id === priceId);
  if (!product || !pack || !priceIdPattern.test(priceId)) {
    redirect(`${path}state=input`);
  }

  const amount = hundredths(field(form, "amount"));
  const label = field(form, "label");
  if (label.length > 120) redirect(`${path}state=input`);
  const saleText = field(form, "sale");
  const sale = saleText ? hundredths(saleText) : null;
  if (amount === null || (saleText && (sale === null || sale <= 0 || sale >= amount))) {
    redirect(`${path}state=price`);
  }
  const referenceText = field(form, "sale_reference");
  const reference = sale === null ? null : referenceText ? hundredths(referenceText)
    : !form.has("sale_reference") && sale === pack.sale_amount ? pack.sale_reference_amount ?? null : null;
  if (sale !== null && referenceText && (reference === null || reference <= sale)) {
    redirect(`${path}state=sale_reference`);
  }

  const { error } = await client.from("storefront_packages")
    .update({
      unit_amount: amount, sale_amount: sale, sale_reference_amount: reference, label: label || null,
      active: product.default_price_id === priceId || form.has("active"),
    })
    .eq("product_id", productId).eq("id", priceId);
  if (error) redirect(`${path}state=error`);
  refreshStorefront(productId);
  redirect(`${path}state=saved`);
}

export async function addPackage(lang: string, productId: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, productId);
  const label = field(form, "label");
  const amount = hundredths(field(form, "amount"));
  if (!productIdPattern.test(productId) || !label || label.length > 120 || amount === null) {
    redirect(`${path}state=input`);
  }
  const { error } = await client.rpc("add_storefront_package", {
    p_product_id: productId,
    p_id: `price_shop_${randomUUID().replace(/-/g, "")}`,
    p_label: label,
    p_amount: amount,
  });
  if (error) redirect(`${path}state=error`);
  refreshStorefront(productId);
  redirect(`${path}state=saved`);
}

export async function saveCatalogPrice(lang: string, form: FormData) {
  const client = await staffClient();
  const product = field(form, "product");
  const path = adminPath(lang, product);
  const level = field(form, "level") || "standard";
  const sku = field(form, "sku");
  const amount = hundredths(field(form, "amount"));
  if (!productIdPattern.test(product) || !["standard", "A", "B", "C"].includes(level) || !sku || sku.length > 120 || amount === null) {
    redirect(`${path}state=input`);
  }
  const { error } = await client.from("reseller_catalog_prices").upsert({
    stripe_product_id: product, package_sku: sku, price_level: level, unit_amount_ex_vat: amount, active: form.has("active"),
  }, { onConflict: "stripe_product_id,package_sku,price_level" });
  redirect(`${path}state=${error ? "error" : "saved"}`);
}

export async function saveDiscount(lang: string, id: string, form: FormData) {
  const client = await staffClient();
  const path = adminPath(lang, field(form, "selected_product"));
  const company = field(form, "company");
  const product = field(form, "product");
  const quantity = Number(field(form, "minimum"));
  const fixed = field(form, "price_mode") === "fixed";
  const amount = hundredths(field(form, "discount"));
  if ((id && !uuidPattern.test(id)) || (company && !uuidPattern.test(company)) || (product && !productIdPattern.test(product)) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 999999 || (!company && quantity === 1) ||
      amount === null || (fixed ? !company || !product || quantity !== 1 : amount > 10000)) {
    redirect(`${path}state=input`);
  }
  if (company) {
    const { data, error } = await client.from("reseller_applications").select("id,price_level")
      .eq("id", company).eq("status", "approved").maybeSingle();
    if (error) redirect(`${path}state=error`);
    if (!data) redirect(`${path}state=input`);
    if (fixed) {
      const { data: price, error: priceError } = await client.rpc("reseller_catalog_for_account", {
        p_account_id: null, p_price_level: data.price_level,
      }).eq("stripe_product_id", product).limit(1).maybeSingle();
      if (priceError) redirect(`${path}state=error`);
      if (!price) redirect(`${path}state=reseller_catalog#rabatter`);
    }
  }
  const changes = {
    application_id: company || null, stripe_product_id: product || null, min_quantity: quantity,
    discount_bps: fixed ? 0 : amount, fixed_unit_amount_ex_vat: fixed ? amount : null,
  };
  const rules = client.from("reseller_discount_rules");
  const { error } = await (id ? rules.update(changes).eq("id", id)
    : rules.upsert(changes, { onConflict: "application_id,stripe_product_id,min_quantity" }));
  redirect(`${path}state=${error ? "error" : "saved"}`);
}

export async function deleteDiscount(lang: string, selected: string, id: string) {
  const client = await staffClient();
  const path = adminPath(lang, selected);
  if (!uuidPattern.test(id)) redirect(`${path}state=input`);
  const { error } = await client.from("reseller_discount_rules").delete().eq("id", id);
  redirect(`${path}state=${error ? "error" : "saved"}`);
}
