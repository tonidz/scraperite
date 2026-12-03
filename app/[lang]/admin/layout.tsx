import { localizedPath } from "@/i18n/paths";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";

export const metadata = { robots: { index: false, follow: false } };

const pages = [
  ["", "Översikt"], ["customers", "Kunder"],
  ["orders", "Order"], ["pricing", "Produkter & priser"], ["resellers", "Återförsäljare"],
  ["withdrawals", "Ångerärenden"], ["emails", "Mejlmallar"], ["settings", "Inställningar"],
];

export default async function AdminLayout({ children, params: routeParams }: { children: ReactNode; params: Promise<{ lang: ValidLocale }> }) {
  const { lang } = await routeParams;
  if (!await getStaffUser()) notFound();

  return <>
    <nav aria-label="Backoffice" className="border-b border-[#ECE4DB] bg-white">
      <div className="mx-auto flex max-w-[1160px] flex-wrap gap-x-5 gap-y-2 px-5 py-4 text-sm font-semibold text-[#1F1B17]">
        {pages.map(([path, label]) => <Link className="hover:underline focus-visible:underline" key={path} href={localizedPath(lang, path ? `/admin/${path}` : "/admin")}>{label}</Link>)}
      </div>
    </nav>
    {children}
  </>;
}
