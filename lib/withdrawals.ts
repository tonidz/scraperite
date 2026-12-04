import { cookies } from "next/headers";
import { company } from "@/lib/company";
import { EmailService } from "@/lib/email-service";
import { guestOrderOrigin, hashGuestToken, parseGuestToken } from "@/lib/guest-orders";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { ValidLocale } from "@/i18n/config";

export const withdrawalCookie = "scraperite_withdrawal_receipt";
export const withdrawalFields = "id,lang,customer_name,customer_email,order_reference,items,proof_method,received_at,handled_at,customer_notified_at,admin_notified_at";

export type Withdrawal = {
  id: string;
  lang: ValidLocale;
  customer_name: string;
  customer_email: string | null;
  order_reference: string;
  items: string;
  proof_method: "email" | "download";
  received_at: string;
  handled_at: string | null;
  customer_notified_at: string | null;
  admin_notified_at: string | null;
};

export async function readWithdrawalReceipt() {
  const token = parseGuestToken((await cookies()).get(withdrawalCookie)?.value);
  if (!token) return null;
  const { data, error } = await getSupabaseAdmin().from("withdrawal_requests").select(withdrawalFields)
    .eq("receipt_hash", hashGuestToken(token)).maybeSingle();
  if (error) throw new Error("Could not read the withdrawal receipt");
  return data as Withdrawal | null;
}

export function withdrawalProof(row: Withdrawal) {
  const sv = row.lang === "sv";
  const timestamp = new Intl.DateTimeFormat(sv ? "sv-SE" : "en-GB", {
    dateStyle: "long", timeStyle: "long", timeZone: "Europe/Stockholm",
  }).format(new Date(row.received_at));

  return buildScraperiteEmail({
    event: "withdrawal-received", lang: row.lang, reference: row.id.slice(0, 8).toUpperCase(),
    name: row.customer_name, order: row.order_reference, items: row.items, timestamp,
  });
}

export async function notifyWithdrawal(row: Withdrawal) {
  const client = getSupabaseAdmin();
  const messages = [];
  if (row.proof_method === "email" && row.customer_email && !row.customer_notified_at) {
    messages.push({
      recipient: row.customer_email, message: withdrawalProof(row), column: "customer_notified_at",
    });
  }
  if (!row.admin_notified_at) {
    messages.push({
      recipient: process.env.ORDER_NOTIFICATION_EMAIL || company.email,
      message: buildScraperiteEmail({
        event: "admin-withdrawal", lang: row.lang, reference: row.id.slice(0, 8).toUpperCase(),
        adminUrl: new URL(`/${row.lang}/admin/withdrawals#${row.id}`, guestOrderOrigin()).href,
      }),
      column: "admin_notified_at",
    });
  }

  return Promise.all(messages.map(async ({ recipient, message, column }) => {
    const result = await EmailService.sendTransactionalEmail({ to: recipient, ...message }, `withdrawal-${row.id}-${column}`);
    if (result.success) {
      const { error } = await client.from("withdrawal_requests")
        .update({ [column]: new Date().toISOString() }).eq("id", row.id).is(column, null);
      return !error;
    }
    return false;
  }));
}
