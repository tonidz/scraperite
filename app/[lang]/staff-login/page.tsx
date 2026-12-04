import { localizedPath } from "@/i18n/paths";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ValidLocale } from "@/i18n/config";
import { getStaffUser } from "@/lib/resellers";
import { STAFF_LINK_COOKIE, validStaffToken } from "@/lib/staff-sign-in";
import { confirmStaffLink, requestStaffLink } from "./actions";

export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function StaffLogin({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: ValidLocale }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const { lang } = await routeParams;
  const { state } = await routeSearchParams;
  const l = (sv: string, en: string) => lang === "en" ? en : sv;
  const confirm = state === "confirm" && validStaffToken((await cookies()).get(STAFF_LINK_COOKIE)?.value);
  if (!confirm && await getStaffUser()) redirect(localizedPath(lang, "/admin"));
  const feedback = state === "sent"
    ? l("Om adressen har behörighet får du en inloggningslänk via e-post.", "If the address has access, you’ll receive a sign-in link by email.")
    : state === "expired" || (state === "confirm" && !confirm)
      ? l("Länken är ogiltig eller har gått ut. Begär en ny.", "The link is invalid or has expired. Request a new one.")
      : state === "unavailable" ? l("Inloggningen är tillfälligt otillgänglig.", "Sign-in is temporarily unavailable.")
        : state === "email" ? l("Ange en giltig e-postadress.", "Enter a valid email address.") : null;
  return <section className="mx-auto max-w-lg px-5 py-16">
    <div className="space-y-5 rounded-2xl border border-[#ECE4DB] bg-white p-6">
      <h1 className="text-3xl font-bold">{l("Logga in i backoffice", "Sign in to back office")}</h1>
      {feedback && <p role="status">{feedback}</p>}
      {confirm ? <form action={confirmStaffLink.bind(null, lang)}>
        <button className="rounded-full brand-button px-5 py-3 font-semibold">{l("Bekräfta inloggning", "Confirm sign-in")}</button>
      </form> : <form action={requestStaffLink.bind(null, lang)} className="space-y-4">
        <label className="block">{l("E-postadress", "Email address")}
          <input type="email" name="email" autoComplete="email" required maxLength={254} className="mt-1 block w-full rounded-lg border p-3" />
        </label>
        <button className="rounded-full brand-button px-5 py-3 font-semibold">{l("Skicka inloggningslänk", "Send sign-in link")}</button>
      </form>}
    </div>
  </section>;
}
