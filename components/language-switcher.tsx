"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, localeNames } from "@/i18n/config";
import { localizedPath, splitLocalePath } from "@/i18n/paths";

export function LanguageSwitcher() {
  const { lang, path } = splitLocalePath(usePathname() ?? "/");

  return (
    <details className="relative">
      <summary className="cursor-pointer rounded-full px-3 py-2 text-sm font-medium hover:bg-white">
        {localeNames[lang]}
      </summary>
      <ul className="absolute right-0 z-10 mt-2 min-w-32 rounded-md border bg-white py-1 shadow-lg">
        {locales.map((locale) => <li key={locale}>
          <Link href={localizedPath(locale, path)} hrefLang={locale} lang={locale}
            aria-current={lang === locale ? "page" : undefined}
            className="block whitespace-nowrap px-4 py-2 text-sm hover:bg-[#FBF8F4] aria-[current=page]:font-semibold">
            {localeNames[locale]}
          </Link>
        </li>)}
      </ul>
    </details>
  );
}
