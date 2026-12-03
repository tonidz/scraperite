import { localizedPath } from "@/i18n/paths";
import { AuthForm } from "@/components/auth/auth-form";
import Link from "next/link";
import { getDictionary } from "@/i18n/get-dictionary";
import type { ValidLocale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({
  params: routeParams,
}: {
  params: Promise<{ lang: ValidLocale }>;
}) {
  const { lang } = await routeParams;
  const dict = await getDictionary(lang);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFE566] to-[#FFD700] pt-24 pb-12 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-black">
            {dict.login.title}
          </h1>
          <p className="text-gray-700">{dict.login.description}</p>
        </div>
        <AuthForm dict={dict.login} />
        <Link className="mt-5 block text-center underline" href={localizedPath(lang, "/staff-login")}>
          {lang === "sv" ? "Logga in i backoffice" : "Sign in to back office"}
        </Link>
      </div>
    </div>
  );
}
