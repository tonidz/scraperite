import "../globals.css";
import { notFound } from "next/navigation";
import { BrandProvider } from "@/components/brand-logo";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar/index";
import { Footer } from "@/components/footer/footer";
import { Toaster } from "@/components/ui/toaster";
import { locales, type ValidLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { CookieConsent } from "@/components/cookie-consent";
import { AuthProvider } from "@/lib/context/auth-context";
import { CartProvider } from "@/components/cart/cart-provider";
import { readSiteSettings } from "@/lib/site-settings";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function LocaleLayout({
  children,
  params: routeParams,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: ValidLocale }>;
}) {
  const { lang } = await routeParams;
  if (!locales.includes(lang)) notFound();
  const [dict, settings] = await Promise.all([getDictionary(lang), readSiteSettings()]);

  return (
    <div lang={lang}>
      <BrandProvider light={settings.logo_url} dark={settings.logo_dark_url}>
        <AuthProvider>
          <Providers>
            <CartProvider>
              <div className="flex min-h-screen flex-col" data-storefront>
                <Navbar dict={dict.nav} />
                <main className="flex-1 bg-[#FBF8F4]">{children}</main>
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
