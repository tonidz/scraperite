"use server";

import { localizedPath } from "@/i18n/paths";
import { MAX_FEATURED_PRODUCTS, retailProducts } from "@/lib/catalog";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { homeCopyLimits, seoLimits } from "@/lib/site-settings";
import { isStaticSeoPath } from "@/lib/storefront-seo";
import { saveStorefrontImage } from "@/lib/storefront-media";
import { getProducts } from "@/lib/stripe/products";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Asset = "logo_url" | "logo_dark_url" | "hero_image_url";

function value(form: FormData, name: string) {
  const entry = form.get(name);
  return typeof entry === "string" ? entry.trim() : "";
}

function locale(lang: string): ValidLocale {
  return lang === "en" ? "en" : "sv";
}

function settingsUrl(lang: string, tab: "brand" | "home" | "seo", params: Record<string, string> = {}) {
  return `${localizedPath(lang, "/admin/settings")}?${new URLSearchParams({ tab, ...params })}`;
}

async function staffClient() {
  if (!await getStaffUser()) notFound();
  return getSupabaseAdmin();
}

export async function saveSiteAsset(lang: string, field: Asset, form: FormData) {
  const client = await staffClient();
  if (field !== "logo_url" && field !== "logo_dark_url" && field !== "hero_image_url") notFound();
  const returnUrl = settingsUrl(lang, field === "hero_image_url" ? "home" : "brand",
    field === "hero_image_url" ? { language: locale(value(form, "language")) } : {});
  const url = await saveStorefrontImage(client, form, "image_url", field, returnUrl);
  const { error } = await client.from("storefront_site_settings").update({ [field]: url }).eq("id", true);
  if (error) redirect(`${returnUrl}&state=error`);

  revalidatePath("/[lang]", "layout");
  redirect(`${returnUrl}&state=saved`);
}

export async function saveHomeCopy(lang: string, editingLanguage: ValidLocale, form: FormData) {
  const client = await staffClient();
  if (editingLanguage !== "sv" && editingLanguage !== "en") notFound();
  const returnUrl = settingsUrl(lang, "home", { language: editingLanguage });
  const changes = Object.fromEntries(Object.keys(homeCopyLimits).map((field) => [field, value(form, field)]));
  if (!changes.heading || !changes.shop_button || !changes.reseller_button ||
      Object.entries(homeCopyLimits).some(([field, max]) => changes[field].length > max)) {
    redirect(`${returnUrl}&state=input`);
  }

  const { error } = await client.from("storefront_home_copy").upsert({ lang: editingLanguage, ...changes }, { onConflict: "lang" });
  if (error) redirect(`${returnUrl}&state=error`);
  revalidatePath(`/${editingLanguage}`);
  redirect(`${returnUrl}&state=saved`);
}

export async function setChristmasLights(lang: string, editingLanguage: ValidLocale, enabled: boolean) {
  const client = await staffClient();
  if (typeof enabled !== "boolean") notFound();

  const returnUrl = settingsUrl(lang, "home", { language: locale(editingLanguage) });
  const { error } = await client.from("storefront_site_settings")
    .update({ christmas_lights_enabled: enabled }).eq("id", true).select("id").single();
  if (error) redirect(`${returnUrl}&state=error`);

  revalidatePath("/");
  revalidatePath("/[lang]", "page");
  redirect(`${returnUrl}&state=saved`);
}

export async function saveFeaturedProducts(lang: string, form: FormData) {
  const client = await staffClient();
  const returnUrl = settingsUrl(lang, "home", { language: locale(value(form, "language")) });
  const requestedCount = value(form, "featured_count");
  const count = Number(requestedCount);
  if (!/^\d$/.test(requestedCount) || count > MAX_FEATURED_PRODUCTS) {
    redirect(`${returnUrl}&state=products`);
  }

  const slots = Array.from({ length: MAX_FEATURED_PRODUCTS }, (_, index) => value(form, `featured_${index + 1}`));
  const visibleIds = slots.slice(0, count).filter(Boolean);
  const availableIds = new Set(retailProducts(await getProducts()).map(({ id }) => id));
  if (new Set(visibleIds).size !== visibleIds.length || visibleIds.some((id) => !availableIds.has(id))) {
    redirect(`${returnUrl}&state=products`);
  }

  const { error } = await client.from("storefront_site_settings")
    .update({
      featured_count: count,
      featured_product_ids: slots.map((id, index) => availableIds.has(id) && slots.indexOf(id) === index ? id : ""),
    }).eq("id", true).select("id").single();
  if (error) redirect(`${returnUrl}&state=error`);

  revalidatePath("/");
  revalidatePath("/[lang]", "page");
  redirect(`${returnUrl}&state=saved`);
}

export async function savePageSeo(lang: string, editingLanguage: ValidLocale, path: string, form: FormData) {
  const client = await staffClient();
  if (editingLanguage !== "sv" && editingLanguage !== "en") notFound();
  if (!isStaticSeoPath(path) && !(await getProducts()).some(({ id }) => path === `/products/${id}`)) notFound();

  const returnUrl = settingsUrl(lang, "seo", { language: editingLanguage, page: path });
  const changes = Object.fromEntries(Object.keys(seoLimits).map((field) => [field, value(form, field) || null]));
  if (Object.entries(seoLimits).some(([field, max]) => (changes[field]?.length ?? 0) > max)) {
    redirect(`${returnUrl}&state=input`);
  }

  const image = await saveStorefrontImage(client, form, "og_image_url", "sharing", returnUrl);
  const { error } = await client.from("storefront_page_seo").upsert({
    lang: editingLanguage, path, ...changes, og_image_url: image,
  }, { onConflict: "lang,path" });
  if (error) redirect(`${returnUrl}&state=error`);
  revalidatePath(`/${editingLanguage}${path === "/" ? "" : path}`);
  redirect(`${returnUrl}&state=saved`);
}
