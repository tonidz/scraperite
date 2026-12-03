"use server";

import { localizedPath } from "@/i18n/paths";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { homeCopyLimits, MAX_FEATURED_PRODUCTS, seoLimits } from "@/lib/site-settings";
import { isStaticSeoPath } from "@/lib/storefront-seo";
import { getProducts } from "@/lib/stripe/products";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Asset = "logo_url" | "logo_dark_url" | "hero_image_url";
type Client = ReturnType<typeof getSupabaseAdmin>;

const bucket = "storefront-media";
const maxImageBytes = 2 * 1024 * 1024;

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

function imageType(bytes: Uint8Array) {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, position) => bytes[position] === byte)) {
    return { extension: "png", mime: "image/png" };
  }
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { extension: "jpg", mime: "image/jpeg" };
  }
  if (String.fromCharCode(...Array.from(bytes.slice(0, 4))) === "RIFF" &&
      String.fromCharCode(...Array.from(bytes.slice(8, 12))) === "WEBP") {
    return { extension: "webp", mime: "image/webp" };
  }
  return null;
}

function isImageUrl(url: string) {
  if (!url || url.length > 2048) return false;
  if (/^\/(?!\/)[^\s\\?#]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") return true;
    const localStorage = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return process.env.NODE_ENV === "development" && parsed.protocol === "http:" && typeof localStorage === "string" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname) && parsed.origin === new URL(localStorage).origin;
  } catch {
    return false;
  }
}

async function saveImage(client: Client, form: FormData, urlField: string, folder: string, returnUrl: string) {
  const image = form.get("image_file");
  if (image && typeof image !== "string" && image.size > 0) {
    if (image.size > maxImageBytes) redirect(`${returnUrl}&state=image`);
    const type = imageType(new Uint8Array(await image.slice(0, 12).arrayBuffer()));
    if (!type || type.mime !== image.type) redirect(`${returnUrl}&state=image`);

    const path = `${folder}/${randomUUID()}.${type.extension}`;
    const storage = client.storage.from(bucket);
    const { error } = await storage.upload(path, image, { contentType: type.mime, cacheControl: "31536000" });
    if (error) redirect(`${returnUrl}&state=error`);
    return storage.getPublicUrl(path).data.publicUrl;
  }

  const url = value(form, urlField);
  if (url && !isImageUrl(url)) redirect(`${returnUrl}&state=image_url`);
  return url || null;
}

export async function saveSiteAsset(lang: string, field: Asset, form: FormData) {
  const client = await staffClient();
  if (field !== "logo_url" && field !== "logo_dark_url" && field !== "hero_image_url") notFound();
  const returnUrl = settingsUrl(lang, field === "hero_image_url" ? "home" : "brand",
    field === "hero_image_url" ? { language: locale(value(form, "language")) } : {});
  const url = await saveImage(client, form, "image_url", field, returnUrl);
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

export async function saveFeaturedProducts(lang: string, form: FormData) {
  const client = await staffClient();
  const returnUrl = settingsUrl(lang, "home", { language: locale(value(form, "language")) });
  const count = value(form, "featured_count");
  const slots = Array.from({ length: MAX_FEATURED_PRODUCTS }, (_, index) => value(form, `featured_${index + 1}`));
  const ids = slots.filter(Boolean);
  if (!/^\d$/.test(count) || Number(count) > MAX_FEATURED_PRODUCTS || new Set(ids).size !== ids.length) {
    redirect(`${returnUrl}&state=products`);
  }

  const active = new Set((await getProducts()).filter((product) => product.defaultPrice).map((product) => product.id));
  if (ids.some((id) => !active.has(id))) redirect(`${returnUrl}&state=products`);

  const { error } = await client.from("storefront_site_settings")
    .update({ featured_count: Number(count), featured_product_ids: slots }).eq("id", true);
  if (error) redirect(`${returnUrl}&state=error`);
  revalidatePath("/sv");
  revalidatePath("/en");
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

  const image = await saveImage(client, form, "og_image_url", "sharing", returnUrl);
  const { error } = await client.from("storefront_page_seo").upsert({
    lang: editingLanguage, path, ...changes, og_image_url: image,
  }, { onConflict: "lang,path" });
  if (error) redirect(`${returnUrl}&state=error`);
  revalidatePath(`/${editingLanguage}${path === "/" ? "" : path}`);
  redirect(`${returnUrl}&state=saved`);
}
