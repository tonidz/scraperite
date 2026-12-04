"use server";

import { localizedPath } from "@/i18n/paths";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sendGuestOrderLink, validGuestEmail } from "@/lib/guest-order-mail";
import { guestDestinationPath, type GuestDestination } from "@/lib/guest-order-destination";
import { deliverResellerNotifications } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  guestCookieOptions,
  guestLinkCookie,
  guestSessionCookie,
  guestSessionHash,
  hashGuestToken,
  makeGuestToken,
  parseGuestToken,
} from "@/lib/guest-orders";

export async function requestOrderLink(lang: "sv" | "en", formData: FormData) {
  const locale = lang === "en" ? "en" : "sv";
  const destination = formData.get("destination") === "resellers" ? "resellers" : undefined;
  const target = guestDestinationPath(locale, destination);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!validGuestEmail(email)) redirect(`${target}?state=email`);

  const client = getSupabaseAdmin();
  if (destination === "resellers") {
    const { data, error } = await client.from("reseller_applications").select("id").eq("email", email).maybeSingle();
    if (error) redirect(`${target}?state=unavailable`);
    if (!data) redirect(`${target}?state=sent`);
  }

  const token = makeGuestToken();
  const { data: issued, error } = await client.rpc("issue_guest_order_link", {
    p_email: email,
    p_token_hash: hashGuestToken(token),
  });
  if (error) redirect(`${target}?state=unavailable`);

  if (issued) {
    const result = await sendGuestOrderLink(locale, email, token, destination);
    if (!result.success) redirect(`${target}?state=unavailable`);
  }

  redirect(`${target}?state=sent`);
}

export async function confirmOrderLink(lang: "sv" | "en", destination?: GuestDestination) {
  const path = localizedPath(lang, "/orders");
  const target = guestDestinationPath(lang, destination);
  const cookieStore = await cookies();
  const pending = parseGuestToken(cookieStore.get(guestLinkCookie)?.value);
  if (!pending) redirect(`${target}?state=expired`);

  const token = makeGuestToken();
  const hashes = { p_token_hash: hashGuestToken(pending), p_session_hash: hashGuestToken(token) };
  const client = getSupabaseAdmin();
  const application = destination === "reseller-application";
  const { data: redeemed, error } = application
    ? await client.rpc("redeem_reseller_application_link", hashes)
    : await client.rpc("redeem_guest_order_link", hashes);
  if (error) redirect(`${target}?state=unavailable`);

  cookieStore.set(guestLinkCookie, "", { ...guestCookieOptions, path, maxAge: 0 });
  if (!redeemed) redirect(`${target}?state=expired`);

  cookieStore.set(guestSessionCookie, token, { ...guestCookieOptions, path: "/", maxAge: 60 * 60 });
  if (application && typeof redeemed === "string") {
    await deliverResellerNotifications(redeemed);
    redirect(`${target}?state=submitted#ansok`);
  }
  redirect(target);
}

export async function signOutOfOrders(lang: "sv" | "en", destination?: "resellers") {
  const path = localizedPath(lang, destination === "resellers" ? "/resellers/login" : "/orders");
  const sessionHash = await guestSessionHash();
  if (sessionHash) {
    const { error } = await getSupabaseAdmin().from("guest_order_sessions").delete().eq("token_hash", sessionHash);
    if (error) redirect(`${path}?state=signout`);
  }

  (await cookies()).set(guestSessionCookie, "", { ...guestCookieOptions, path: "/", maxAge: 0 });
  redirect(path);
}
