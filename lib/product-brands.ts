import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type ProductBrand = {
  id: string;
  name: string;
  logo_url: string | null;
};

const fields = "id,name,logo_url";

export async function listProductBrands(): Promise<ProductBrand[]> {
  const { data, error } = await getSupabaseAdmin().from("storefront_brands")
    .select(fields).order("name").order("id");
  if (error) throw new Error("Could not load product brands");
  return data;
}

export async function readProductBrand(id: string): Promise<ProductBrand | null> {
  const { data, error } = await getSupabaseAdmin().from("storefront_brands")
    .select(fields).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load the product brand");
  return data;
}
