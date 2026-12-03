"use server";

import { localizedPath } from "@/i18n/paths";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EmailService } from "@/lib/email-service";
import { guestCookieOptions, guestOrderOrigin, hashGuestToken } from "@/lib/guest-orders";
import { isStaffUser } from "@/lib/resellers";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";
import { STAFF_LINK_COOKIE, STAFF_LINK_SECONDS, validStaffToken } from "@/lib/staff-sign-in";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function requestStaffLink(language: string, form: FormData) {
  const lang = language === "en" ? "en" : "sv";
  const path = localizedPath(lang, "/staff-login");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`${path}?state=email`);

  const client = getSupabaseAdmin();
  const { data: userId, error } = await client.rpc("claim_staff_sign_in_link", { p_email: email });
  if (error) redirect(`${path}?state=unavailable`);
  if (!userId) redirect(`${path}?state=sent`);

  const result = await client.auth.admin.generateLink({ type: "magiclink", email });
  const token = result.data?.properties?.hashed_token;
  if (result.error || result.data?.user?.id !== userId || !validStaffToken(token)) redirect(`${path}?state=sent`);

  const hash = hashGuestToken(token);
  const { error: saveError } = await client.from("staff_sign_in_links").update({ token_hash: hash }).eq("user_id", userId);
  if (saveError) redirect(`${path}?state=sent`);
  const link = new URL(`${path}/link`, guestOrderOrigin());
  link.searchParams.set("token", token);
  const message = buildScraperiteEmail({ event: "sign-in", staff: true, lang, link: link.href });
  await EmailService.sendTransactionalEmail({ to: email, ...message }, "staff-sign-in-" + hash);
  redirect(`${path}?state=sent`);
}

export async function confirmStaffLink(language: string) {
  const lang = language === "en" ? "en" : "sv";
  const path = localizedPath(lang, "/staff-login");
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_LINK_COOKIE)?.value;
  cookieStore.set(STAFF_LINK_COOKIE, "", { ...guestCookieOptions, path, maxAge: 0 });
  if (!validStaffToken(token)) redirect(`${path}?state=expired`);

  const { data: link, error } = await getSupabaseAdmin().from("staff_sign_in_links").select("user_id")
    .eq("token_hash", hashGuestToken(token))
    .gt("requested_at", new Date(Date.now() - STAFF_LINK_SECONDS * 1000).toISOString()).maybeSingle();
  if (error || !link) redirect(`${path}?state=expired`);

  const client = await createClient();
  const { data, error: verifyError } = await client.auth.verifyOtp({ type: "magiclink", token_hash: token });
  if (verifyError || !data.user || !data.session) redirect(`${path}?state=expired`);
  if (data.user.id !== link.user_id || !isStaffUser(data.user)) {
    await client.auth.signOut({ scope: "local" });
    redirect(`${path}?state=expired`);
  }
  redirect(localizedPath(lang, "/admin"));
}
