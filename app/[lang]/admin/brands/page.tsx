import Image from "next/image";
import { notFound } from "next/navigation";
import { listProductBrands, type ProductBrand } from "@/lib/product-brands";
import { getStaffUser } from "@/lib/resellers";
import styles from "../admin.module.css";
import { saveProductBrand } from "./actions";

const feedback = new Map([
  ["saved", "Varumärket är sparat."],
  ["input", "Ange ett varumärkesnamn på högst 120 tecken."],
  ["image", "Välj en PNG-, JPG- eller WebP-bild på högst 2 MB."],
  ["image_url", "Ange en giltig bildadress som börjar med https://."],
  ["duplicate", "Det finns redan ett varumärke med det namnet."],
  ["error", "Varumärket kunde inte sparas. Försök igen."],
]);

const control = "mt-1 block w-full rounded-lg border border-[#D5C9BE] bg-white px-3 py-2";

function BrandForm({ lang, brand }: { lang: string; brand?: ProductBrand }) {
  return (
    <form action={saveProductBrand.bind(null, lang, brand?.id ?? null)} className="grid gap-4 sm:grid-cols-2">
      <label>Namn<input className={control} name="name" required maxLength={120} defaultValue={brand?.name} /></label>
      <label>Bildadress<input className={control} name="logo_url" maxLength={2048} defaultValue={brand?.logo_url ?? ""} placeholder="https://" /></label>
      <label>Ladda upp logotyp
        <input className={control} name="image_file" type="file" accept="image/png,image/jpeg,image/webp" />
        <span className="mt-1 block text-sm text-[#5E554D]">PNG, JPG eller WebP, max 2 MB. Uppladdad fil ersätter bildadressen.</span>
      </label>
      <div className="self-end"><button className="rounded-full bg-[#1F1B17] px-4 py-2 font-semibold text-white">
        {brand ? "Spara varumärke" : "Lägg till varumärke"}
      </button></div>
    </form>
  );
}

export default async function BrandsPage({ params, searchParams }: {
  params: Promise<{ lang: "sv" | "en" }>;
  searchParams: Promise<{ state?: string }>;
}) {
  if (!await getStaffUser()) notFound();
  const [{ lang }, { state }, brands] = await Promise.all([params, searchParams, listProductBrands()]);
  const message = feedback.get(state ?? "");

  return (
    <section className={styles.page}>
      <div className="mb-6">
        <h1 className="text-4xl font-extrabold">Varumärken</h1>
        <p className="mt-2 text-[#5E554D]">Lägg upp varumärken och välj sedan vilket som visas på respektive produktsida under Produkter &amp; priser.</p>
      </div>
      {message && <p role="status" className="mb-4 rounded-xl bg-[#FDEBDD] p-4">{message}</p>}
      <div className="space-y-5">
        <section className={`${styles.panel} space-y-4`}>
          <h2 className="text-xl font-bold">Nytt varumärke</h2>
          <BrandForm lang={lang} />
        </section>
        {brands.map((brand) => (
          <section key={brand.id} className={`${styles.panel} space-y-4`}>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">{brand.name}</h2>
              {brand.logo_url && <Image src={brand.logo_url} alt="" width={118} height={48}
                className="h-12 w-[118px] object-contain" unoptimized />}
            </div>
            <BrandForm lang={lang} brand={brand} />
          </section>
        ))}
      </div>
    </section>
  );
}
