import { cache } from "react";
import type { ValidLocale } from "@/i18n/config";
import { catalogProductStory } from "@/lib/catalog-product-stories";
import type { ProductChapter } from "@/lib/product-chapters";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const readProductChapters = cache(async (productId: string, lang: ValidLocale): Promise<ProductChapter[]> => {
  const { data, error } = await getSupabaseAdmin().from("storefront_product_chapters")
    .select("chapter,heading,body,image_url,image_alt").eq("product_id", productId).eq("lang", lang);
  if (error) throw new Error("Could not read the product chapters", { cause: error });
  const saved = data as ProductChapter[];
  const story = lang === "sv" ? catalogProductStory(productId) : [];
  if (!story.length) return saved;

  return story.map((section) => {
    const edited = saved.find((item) => item.chapter === section.chapter);
    if (!edited) return section;
    return {
      ...edited,
      heading: edited.heading ?? section.heading,
      body: edited.body ?? section.body,
    };
  });
});
