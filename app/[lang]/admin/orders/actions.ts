"use server";

import { localizedPath } from "@/i18n/paths";
import { redirect } from "next/navigation";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";
import { sendCheckoutNotification } from "@/lib/order-mail";
import { guestOrderOrigin } from "@/lib/guest-orders";

export async function shipOrder(lang: "sv" | "en", id: string, form: FormData) {
  const staff = await getStaffUser();
  if (!staff || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return;
  const path = localizedPath(lang, `/admin/orders?order=${id}`);
  const number = String(form.get("tracking_number") ?? "").trim();
  const carrier = String(form.get("carrier") ?? "").trim();
  const url = String(form.get("tracking_url") ?? "").trim();
  let trackingUrl: string | null = null;
  try {
    if (url) {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.href.length > 2000) throw new Error();
      trackingUrl = parsed.href;
    }
  } catch {
    redirect(`${path}&state=tracking`);
  }

  if (!number || number.length > 100 || carrier.length > 100) redirect(`${path}&state=tracking`);
  const supabase = getSupabaseAdmin();
  const { data: shipped, error } = await supabase.rpc("ship_scraperite_order", {
    p_id: id, p_staff_id: staff.id, p_number: number, p_url: trackingUrl, p_carrier: carrier || null,
  });
  if (error || shipped !== true) redirect(`${path}&state=unavailable`);

  const { data: order, error: readError } = await supabase.from("orders")
    .select("stripe_session_id,customer_email,metadata").eq("id", id).single();
  if (readError || !order) redirect(`${path}&state=mail_pending`);

  const locale = order.metadata?.lang === "en" ? "en" : "sv";
  try {
    const message = buildScraperiteEmail({
      event: "order-shipped", lang: locale, reference: order.stripe_session_id.slice(-8).toUpperCase(),
      trackingNumber: order.metadata?.tracking_number,
      trackingUrl: order.metadata?.tracking_url, carrier: order.metadata?.carrier,
      ordersUrl: new URL(localizedPath(locale, "/orders"), guestOrderOrigin()).href,
    });
    await sendCheckoutNotification(id, "shipping", order.customer_email, message);
  } catch {
    redirect(`${path}&state=mail_pending`);
  }
  redirect(path);
}
