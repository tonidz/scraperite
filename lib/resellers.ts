import { EmailService } from "@/lib/email-service";
import { company as seller } from "@/lib/company";
import { guestOrderOrigin, guestSessionHash } from "@/lib/guest-orders";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";

export type ResellerAccount = {
  id: string;
  email: string;
  company_name: string;
  status: "pending" | "approved" | "rejected";
  price_level: "standard" | "A" | "B" | "C" | null;
  invoice_enabled: boolean;
};

export type ResellerPrice = {
  stripe_product_id: string;
  package_sku: string;
  base_unit_amount_ex_vat: number;
  discount_bps: number;
  quantity_breaks: { min_quantity: number; discount_bps: number }[];
};

export async function getResellerSession() {
  const hash = await guestSessionHash();
  if (!hash) return null;
  const supabase = getSupabaseAdmin();
  const { data: session, error } = await supabase.from("guest_order_sessions").select("email")
    .eq("token_hash", hash).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new Error("Could not read the reseller session");
  if (!session) return null;
  const { data, error: accountError } = await supabase.rpc("read_reseller_account", { p_session_hash: hash });
  if (accountError) throw new Error("Could not read the reseller account");
  return { hash, email: session.email as string, account: (data?.[0] ?? null) as ResellerAccount | null };
}

export async function getStaffUser() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  return user && isStaffUser(user) ? user : null;
}

export function isStaffUser(user: { app_metadata: Record<string, unknown>; role?: string }) {
  const staffRoles = ["admin", "super_admin"];
  const { role } = user.app_metadata;
  return (typeof role === "string" && staffRoles.includes(role)) || staffRoles.includes(user.role ?? "");
}

export async function deliverResellerNotifications(recordId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("reseller_notifications")
    .select("id,event,payload").eq("record_id", recordId).is("sent_at", null);
  if (error) return false;

  const deliveries = await Promise.all((data ?? []).map(async (notice) => {
    const { data: claim, error: claimError } = await supabase.rpc("claim_reseller_notification", { p_id: notice.id });
    if (claimError || typeof claim !== "string") return false;
    const { email, company, level, lines, reference, total_ex_vat, registration_number, contact } = notice.payload;
    const origin = guestOrderOrigin();
    const adminAddress = process.env.ORDER_NOTIFICATION_EMAIL || seller.email;
    const portalUrl = new URL("/resellers/portal", origin).href;
    const order = {
      reference: recordId.slice(0, 8).toUpperCase(),
      items: Array.isArray(lines) ? lines.map((item) => ({
        name: item.sku, quantity: item.quantity, total: item.total_ex_vat,
      })) : [],
      total: total_ex_vat,
      currency: "SEK",
    };

    let message: ReturnType<typeof buildScraperiteEmail>;
    let to = email as string;
    switch (notice.event) {
      case "application_customer":
        message = buildScraperiteEmail({ event: "application-received", company });
        break;
      case "application_admin":
        to = adminAddress;
        message = buildScraperiteEmail({ event: "admin-application", company, email, registrationNumber: registration_number, contact,
          adminUrl: new URL(`/admin/resellers#${recordId}`, origin).href });
        break;
      case "approved":
        message = buildScraperiteEmail({ event: "reseller-approved", company, level, portalUrl });
        break;
      case "order_customer":
        message = buildScraperiteEmail({ event: "reseller-order", order, company, purchaseOrder: reference, level, portalUrl });
        break;
      case "order_admin":
        to = adminAddress;
        message = buildScraperiteEmail({ event: "admin-order", order, customer: company, email, channel: "B2B", purchaseOrder: reference,
          adminUrl: new URL(`/admin/orders?channel=b2b&order=${recordId}`, origin).href });
        break;
      default:
        return false;
    }
    const result = await EmailService.sendTransactionalEmail({ to, ...message }, `b2b-${notice.id}`);
    if (!result.success) return false;
    const { error: saveError } = await supabase.from("reseller_notifications")
      .update({ sent_at: new Date().toISOString(), claim_id: null }).eq("id", notice.id).eq("claim_id", claim);
    return !saveError;
  }));
  return deliveries.every(Boolean);
}
