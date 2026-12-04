"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { localizedPath } from "@/i18n/paths";
import { getStaffUser } from "@/lib/resellers";
import { saveStorefrontImage } from "@/lib/storefront-media";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function saveProductBrand(lang: string, id: string | null, form: FormData) {
  if (!await getStaffUser()) notFound();
  if (id && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) notFound();

  const path = localizedPath(lang, "/admin/brands");
  const entry = form.get("name");
  const name = typeof entry === "string" ? entry.trim() : "";
  if (!name || name.length > 120) redirect(`${path}?state=input`);

  const client = getSupabaseAdmin();
  const logo = await saveStorefrontImage(client, form, "logo_url", "product-brands", path);
  const changes = { name, logo_url: logo };
  const table = client.from("storefront_brands");
  const { data, error } = await (id ? table.update(changes).eq("id", id) : table.insert(changes))
    .select("id").maybeSingle();
  if (error?.code === "23505") redirect(`${path}?state=duplicate`);
  if (error || !data) redirect(`${path}?state=error`);

  revalidatePath("/[lang]/products/[id]", "page");
  revalidatePath("/[lang]/admin/pricing", "page");
  redirect(`${path}?state=saved`);
}
