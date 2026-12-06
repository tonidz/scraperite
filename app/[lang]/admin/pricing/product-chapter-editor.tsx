import Image from "next/image";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { localizedPath } from "@/i18n/paths";
import type { ValidLocale } from "@/i18n/config";
import { defaultProductChapters, productChapters } from "@/lib/product-chapters";
import { readProductChapters } from "@/lib/read-product-chapters";
import type { ShopProduct } from "@/lib/shop-catalog";
import { getProductMetadata } from "@/lib/supabase/products";
import { saveProductChapter } from "./actions";

const control = "mt-1 block w-full rounded-lg border border-[#D5C9BE] bg-white px-3 py-2";
const messages: Record<string, string> = {
  chapter_saved: "Avsnittet är sparat.",
  chapter_input: "Kontrollera fälten och försök igen.",
  image: "Välj en PNG-, JPG- eller WebP-bild på högst 2 MB.",
  image_url: "Ange en giltig bildadress som börjar med https://.",
  error: "Avsnittet kunde inte sparas. Försök igen.",
};

export async function ProductChapterEditor({ lang, contentLang, product, openChapter, state }: {
  lang: ValidLocale;
  contentLang: ValidLocale;
  product: ShopProduct;
  openChapter?: string;
  state?: string;
}) {
  const [chapters, metadata] = await Promise.all([
    readProductChapters(product.id, contentLang),
    getProductMetadata(product.id, contentLang),
  ]);
  const defaults = defaultProductChapters(contentLang,
    product.description !== product.imported_description ? product.description : metadata?.description);
  const productPath = localizedPath(contentLang, `/products/${product.id}`);

  return (
    <section id="produktavsnitt" className="scroll-mt-24 space-y-3" aria-labelledby="product-chapters-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="product-chapters-heading" className="text-lg font-bold">Innehåll på produktsidan</h3>
        <div className="flex flex-wrap items-center gap-3">
          {(["sv", "en"] as const).map(locale => (
            <Link key={locale} href={`?product=${product.id}&tab=innehall&contentLang=${locale}#produktavsnitt`}
              aria-current={contentLang === locale ? "true" : undefined}
              className={contentLang === locale ? "rounded-full bg-[#1F1B17] px-3 py-1 text-white" : "px-3 py-1 underline"}>
              {locale === "sv" ? "Svenska" : "Engelska"}
            </Link>
          ))}
        </div>
      </div>
      <p className="text-sm">Lämna rubrik eller text tom för att visa standardinnehållet. Spara varje avsnitt separat.</p>
      {product.active && <Link className="inline-block text-sm underline" href={`${productPath}#story`}>Visa avsnitten i webbshoppen</Link>}
      {state && messages[state] && <p role="status" className="rounded-xl bg-[#FDEBDD] p-3">{messages[state]}</p>}
      {productChapters.map(({ id, sv }) => {
        const chapter = chapters.find(item => item.chapter === id);
        const customized = Boolean(chapter?.heading || chapter?.body || chapter?.image_url);
        return (
          <details key={`${product.id}:${contentLang}:${id}:${openChapter ?? ""}`} open={openChapter === id ? true : undefined}
            className="rounded-xl border border-[#ECE4DB] p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <span><strong className="block">{sv}</strong>
                <span className="text-sm text-[#5E554D]">{customized ? "Eget innehåll" : "Standardtext visas"}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-1 text-xs font-bold ${customized ? "bg-[#FFF3E8] text-[#9A3D12]" : "bg-[#F6F3EF] text-[#5E554D]"}`}>
                  {customized ? "Anpassad" : "Standard"}
                </span>
                <ChevronRight className="text-[#7B7067]" size={17} aria-hidden="true" />
              </span>
            </summary>
            <form action={saveProductChapter.bind(null, lang, product.id, contentLang, id)} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">Rubrik
                <input className={control} name="heading" maxLength={160} defaultValue={chapter?.heading ?? ""} placeholder={defaults[id].heading} />
              </label>
              <label className="sm:col-span-2">Text
                <textarea className={control} name="body" rows={4} maxLength={12000} defaultValue={chapter?.body ?? ""} placeholder={defaults[id].body} />
              </label>
              <label>Ladda upp bild
                <input className={control} type="file" name="image_file" accept="image/png,image/jpeg,image/webp" />
                <span className="mt-1 block text-sm">PNG, JPG eller WebP, max 2 MB. Filen ersätter bildadressen.</span>
              </label>
              <label>Bildadress
                <input className={control} name="image_url" maxLength={2048} defaultValue={chapter?.image_url ?? ""} placeholder="https://" />
                <span className="mt-1 block text-sm">Töm bildadressen och spara för att ta bort bilden från avsnittet.</span>
              </label>
              {chapter?.image_url && (
                <Image src={chapter.image_url} width={160} height={100} alt={chapter.image_alt ?? ""} unoptimized
                  className="h-24 w-40 rounded-lg border border-[#ECE4DB] object-contain" />
              )}
              <label className="sm:col-span-2">Bildens alt-text
                <input className={control} name="image_alt" maxLength={250} defaultValue={chapter?.image_alt ?? ""} />
              </label>
              <div><button type="submit" className="rounded-full brand-button px-4 py-2 font-semibold">Spara avsnitt</button></div>
            </form>
          </details>
        );
      })}
    </section>
  );
}
