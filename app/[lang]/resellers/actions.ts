"use server";

import { localizedPath } from "@/i18n/paths";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deliverResellerNotifications, getResellerSession, getStaffUser } from "@/lib/resellers";
import { sendGuestOrderLink, validGuestEmail } from "@/lib/guest-order-mail";
import { hashGuestToken, makeGuestToken } from "@/lib/guest-orders";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function applyForReseller(lang: "sv" | "en", form: FormData) {
  const path = localizedPath(lang, "/resellers");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!validGuestEmail(email)) redirect(`${path}?state=email#ansok`);

  const fields = ["company_name", "registration_number", "contact_name", "phone", "business_type", "shipping_address"];
  const p_application: Record<string, string> = {};
  for (const field of [...fields, "website", "message"]) {
    p_application[field] = String(form.get(field) ?? "").trim();
  }
  if (fields.some((field) => !p_application[field] || p_application[field].length > 260) ||
      p_application.website.length > 260 || p_application.message.length > 1800 ||
      form.get("privacy") !== "on") redirect(`${path}?state=input#ansok`);
  if (p_application.website && !/^https?:\/\/[^\s]+$/i.test(p_application.website)) redirect(`${path}?state=input#ansok`);

  const client = getSupabaseAdmin();
  const session = await getResellerSession();
  if (session?.email === email) {
    const { data, error } = await client.rpc("submit_reseller_application", {
      p_session_hash: session.hash,
      p_application,
    });
    if (error || typeof data !== "string") redirect(`${path}?state=unavailable#ansok`);
    await deliverResellerNotifications(data);
    redirect(`${path}?state=submitted#ansok`);
  }

  const token = makeGuestToken();
  const { data: issued, error } = await client.rpc("issue_reseller_application_link", {
    p_email: email, p_token_hash: hashGuestToken(token), p_application,
  });
  if (error) redirect(`${path}?state=unavailable#ansok`);
  if (!issued) redirect(`${path}?state=wait#ansok`);
  const result = await sendGuestOrderLink(lang, email, token, "reseller-application");
  redirect(`${path}?state=${result.success ? "sent" : "unavailable"}#ansok`);
}

export async function placeResellerOrder(lang: "sv" | "en", form: FormData) {
  const path = localizedPath(lang, "/resellers/portal");
  const session = await getResellerSession();
  if (!session || session.account?.status !== "approved" || !session.account.invoice_enabled) return redirect(path);

  const request = String(form.get("request_id") ?? "");
  const reference = String(form.get("purchase_order") ?? "").trim();
  const items = [];
  for (const [field, value] of Array.from(form.entries())) {
    if (!field.startsWith("qty:") || value === "" || value === "0") continue;
    const [, product_id, ...parts] = field.split(":");
    const sku = parts.join(":");
    const quantity = Number(value);
    if (!/^prod_[a-z0-9_]{1,128}$/i.test(product_id) || !sku || sku.length > 120 ||
        !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 999999) redirect(`${path}?state=items`);
    const expected = form.get(`price:${product_id}:${sku}`);
    if (typeof expected !== "string" || !/^\d+$/.test(expected) || Number(expected) > 2147483647) {
      redirect(`${path}?state=items`);
    }
    items.push({ product_id, sku, quantity, expected_unit_amount_ex_vat: Number(expected) });
  }
  if (!uuid.test(request) || items.length < 1 || items.length > 100 || reference.length > 100) {
    redirect(`${path}?state=items`);
  }

  const { data, error } = await getSupabaseAdmin().rpc("place_reseller_order", {
    p_session_hash: session.hash,
    p_request_id: request,
    p_purchase_order: reference,
    p_items: items,
  });
  if (error?.code === "P0001") redirect(`${path}?state=prices`);
  if (error?.code === "P1001") redirect(`${path}?state=stock`);
  if (error || typeof data !== "string") redirect(`${path}?state=unavailable`);
  await deliverResellerNotifications(data);
  redirect(`${path}?order=${encodeURIComponent(data)}`);
}

export async function reviewReseller(lang: "sv" | "en", id: string, form: FormData) {
  const staff = await getStaffUser();
  if (!staff || !uuid.test(id)) return;
  const decision = form.get("decision");
  if (decision !== "approved" && decision !== "rejected") return;
  const requestedLevel = form.get("price_level");
  const level = requestedLevel === "A" || requestedLevel === "B" || requestedLevel === "C" ? requestedLevel : "standard";
  const { data, error } = await getSupabaseAdmin().rpc("review_reseller_application", {
    p_staff_id: staff.id,
    p_id: id,
    p_decision: decision,
    p_level: decision === "approved" ? level : null,
    p_invoice_enabled: form.get("invoice") === "on",
  });
  const path = localizedPath(lang, "/admin/resellers");
  if (error) redirect(`${path}?state=unavailable`);
  if (data === true) await deliverResellerNotifications(id);
  revalidatePath(path);
}


export async function addResellerApplication(lang: "sv" | "en", form: FormData) {
  if (!await getStaffUser()) return;
  const path = localizedPath(lang, "/admin/resellers");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const fields = ["company_name", "registration_number", "contact_name", "phone", "business_type", "shipping_address"];
  const values = fields.map(field => [field, String(form.get(field) ?? "").trim()]);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      values.some(([, value]) => !value || value.length > 260)) redirect(`${path}?state=input`);
  const { error } = await getSupabaseAdmin().from("reseller_applications").insert({ email, ...Object.fromEntries(values) });
  if (error) redirect(`${path}?state=${error.code === "23505" ? "duplicate" : "unavailable"}`);
  revalidatePath(path);
  redirect(path);
}
