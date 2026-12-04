import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { bricolage } from "@/lib/fonts";
import { AdminNav } from "./admin-nav";
import styles from "./admin.module.css";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!await getStaffUser()) notFound();

  return <div className={`${styles.shell} ${bricolage.variable}`} data-admin-shell>
    <AdminNav lang={lang} />
    <div className={styles.content}>{children}</div>
  </div>;
}
