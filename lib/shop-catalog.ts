import { cache } from "react";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type ShopPackage = {
  id: string;
  product_id: string;
  label: string | null;
  unit_amount: number;
  sale_amount: number | null;
  sale_reference_amount?: number | null;
  tax_behavior: "inclusive" | "exclusive" | null;
  active: boolean;
};

export type ShopProduct = {
  id: string;
  name: string;
  imported_name: string | null;
  imported_description: string | null;
  description: string | null;
  images: string[];
  metadata: Record<string, string>;
  default_price_id: string | null;
  active: boolean;
  brand_id: string | null;
  stock_quantity: number | null;
  stock_reserved: number;
  packages: ShopPackage[];
};

const productFields = "id,name,imported_name,imported_description,description,images,metadata,default_price_id,active,brand_id,stock_quantity,stock_reserved,packages:storefront_packages!storefront_packages_product_id_fkey(*)";

export const readShopProduct = cache(async (id: string) => {
  const { data, error } = await getSupabaseAdmin().from("storefront_products").select(productFields).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not read the shop product");
  return data as ShopProduct | null;
});

export const listShopProducts = cache(async (includeInactive = false) => {
  const client = getSupabaseAdmin();
  const products: ShopProduct[] = [];
  const pageSize = 250;

  for (let offset = 0; ; offset += pageSize) {
    const query = client.from("storefront_products").select(productFields).order("id").range(offset, offset + pageSize - 1);
    const { data, error } = await (includeInactive ? query : query.eq("active", true));
    if (error || !data) throw new Error("Could not load the shop catalog");
    products.push(...data as ShopProduct[]);
    if (data.length < pageSize) return products;
  }
});

export function shopPackageAmount(pack: ShopPackage) {
  return pack.sale_amount ?? pack.unit_amount;
}

export function availableStock(product: ShopProduct) {
  return product.stock_quantity === null ? null : product.stock_quantity - product.stock_reserved;
}
