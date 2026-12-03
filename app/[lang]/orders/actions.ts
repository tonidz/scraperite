"use server";

import { localizedPath } from "@/i18n/paths";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EmailService } from "@/lib/email-service";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  guestCookieOptions,
  guestLinkCookie,
  guestOrderOrigin,
  guestSessionCookie,
  guestSessionHash,
  hashGuestToken,
  makeGuestToken,
  parseGuestToken,
} from "@/lib/guest-orders";

export async function requestOrderLink(lang: "sv" | "en", formData: FormData) {
  const locale = lang === "en" ? "en" : "sv";
  const path = localizedPath(locale, "/orders");
  const reseller = formData.get("destination") === "resellers";
  const target = reseller ? localizedPath(locale, "/resellers") : path;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z0-9-]+$/.test(email)) {
    redirect(`${target}?state=email`);
  }

  const token = makeGuestToken();
  const link = new URL(`${path}/link`, guestOrderOrigin());
  link.searchParams.set("token", token);
  if (reseller) link.searchParams.set("destination", "resellers");
  const { data: issued, error } = await getSupabaseAdmin().rpc("issue_guest_order_link", {
    p_email: email,
    p_token_hash: hashGuestToken(token),
  });
  if (error) redirect(`${target}?state=unavailable`);

  if (issued) {
    const message = buildScraperiteEmail({ event: "sign-in", lang: locale, link: link.href });
    const result = await EmailService.sendTransactionalEmail({ to: email, ...message }, "sign-in-" + hashGuestToken(token));
    if (!result.success) redirect(`${target}?state=unavailable`);
  }

  redirect(`${target}?state=sent`);
}

export async function confirmOrderLink(lang: "sv" | "en", destination?: "resellers") {
  const path = localizedPath(lang, "/orders");
  const target = destination === "resellers" ? path.replace(/orders$/, "resellers") : path;
  const cookieStore = await cookies();
  const pending = parseGuestToken(cookieStore.get(guestLinkCookie)?.value);
  if (!pending) return redirect(`${target}?state=expired`);

  const token = makeGuestToken();
  const { data: redeemed, error } = await getSupabaseAdmin().rpc("redeem_guest_order_link", {
    p_token_hash: hashGuestToken(pending),
    p_session_hash: hashGuestToken(token),
  });
  if (error) redirect(`${target}?state=unavailable`);

  cookieStore.set(guestLinkCookie, "", { ...guestCookieOptions, path, maxAge: 0 });
  if (!redeemed) redirect(`${target}?state=expired`);

  cookieStore.set(guestSessionCookie, token, { ...guestCookieOptions, path: "/", maxAge: 60 * 60 });
  redirect(target);
}

export async function signOutOfOrders(lang: "sv" | "en", destination?: "resellers") {
  const path = localizedPath(lang, destination === "resellers" ? "/resellers" : "/orders");
  const sessionHash = await guestSessionHash();
  if (sessionHash) {
    const { error } = await getSupabaseAdmin().from("guest_order_sessions").delete().eq("token_hash", sessionHash);
    if (error) redirect(`${path}?state=signout`);
  }

  (await cookies()).set(guestSessionCookie, "", { ...guestCookieOptions, path: "/", maxAge: 0 });
  redirect(path);
}
