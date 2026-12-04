import "../globals.css";
import { notFound } from "next/navigation";
import { BrandProvider } from "@/components/brand-logo";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar/index";
import { Footer } from "@/components/footer/footer";
import { Toaster } from "@/components/ui/toaster";
import { locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { CookieConsent } from "@/components/cookie-consent";
import { AuthProvider } from "@/lib/context/auth-context";
import { CartProvider } from "@/components/cart/cart-provider";
import { retailProducts } from "@/lib/catalog";
import { getProducts } from "@/lib/stripe/products";
import { readSiteSettings } from "@/lib/site-settings";

const menuProductOrder = new Map([
  ["prod_shop_big_gripper_orange", 0],
  ["prod_shop_wide_gripper_orange", 1],
  ["prod_shop_lil_gripper_mix", 2],
  ["prod_shop_lil_gripper_orange", 3],
]);

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function LocaleLayout({
  children,
  params: routeParams,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await routeParams;
  if (lang !== "sv" && lang !== "en") notFound();
  const [dict, settings, products] = await Promise.all([
    getDictionary(lang),
    readSiteSettings(),
    getProducts().catch((error: unknown) => {
      console.error("Could not load products for the mobile menu", error);
      return [];
    }),
  ]);
  const price = new Intl.NumberFormat(lang === "sv" ? "sv-SE" : "en-GB", {
    style: "currency", currency: "SEK", minimumFractionDigits: 0, maximumFractionDigits: 2,
  });
  const mobileProducts = retailProducts(products)
    .sort((a, b) => (menuProductOrder.get(a.id) ?? 4) - (menuProductOrder.get(b.id) ?? 4))
    .slice(0, 4)
    .map(({ id, name, images, defaultPrice }) => ({
      id, name, image: images[0], price: price.format(defaultPrice.unitAmount / 100),
    }));

  return (
    <div lang={lang}>
      <BrandProvider light={settings.logo_url} dark={settings.logo_dark_url}>
        <AuthProvider>
          <Providers>
            <CartProvider>
              <div className="flex min-h-screen flex-col" data-storefront>
                <Navbar products={mobileProducts} />
                <main className="flex-1 bg-white">{children}</main>
                <Footer lang={lang} dict={dict.footer} />
              </div>
              <Toaster />
            </CartProvider>
          </Providers>
        </AuthProvider>
      </BrandProvider>
      <CookieConsent lang={lang} analyticsId={process.env.NEXT_PUBLIC_GA_ID} />
    </div>
  );
}
