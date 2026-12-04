import { cache } from "react";
import type { ValidLocale } from "@/i18n/config";
import type { ProductChapter } from "@/lib/product-chapters";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const readProductChapters = cache(async (productId: string, lang: ValidLocale): Promise<ProductChapter[]> => {
  const { data, error } = await getSupabaseAdmin().from("storefront_product_chapters")
    .select("chapter,heading,body,image_url,image_alt").eq("product_id", productId).eq("lang", lang);
  if (error) throw new Error("Could not read the product chapters", { cause: error });
  return data as ProductChapter[];
});
