import { EmailService } from "@/lib/email-service";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { EmailTemplate } from "@/types/email";

export async function sendCheckoutNotification(
  orderId: string,
  recipient: "customer" | "admin" | "shipping",
  to: string,
  message: EmailTemplate,
) {
  const supabase = getSupabaseAdmin();
  const { data: claimId, error: claimError } = await supabase.rpc("claim_scraperite_checkout_notification", {
    p_order_id: orderId,
    p_recipient: recipient,
  });
  if (claimError) throw new Error("Could not claim the order notification");
  if (typeof claimId !== "string") {
    const { data, error } = await supabase.from("checkout_notifications").select("sent_at")
      .eq("order_id", orderId).eq("recipient", recipient).maybeSingle();
    if (error || !data?.sent_at) throw new Error("Order notification is still pending");
    return;
  }

  const result = await EmailService.sendTransactionalEmail({ to, ...message }, `order-${orderId}-${recipient}`);
  if (!result.success) throw new Error("Could not deliver the order notification");

  const { data, error } = await supabase.rpc("mark_scraperite_checkout_notification_sent", {
    p_order_id: orderId,
    p_recipient: recipient,
    p_claim_id: claimId,
  });
  if (error || data !== true) throw new Error("Could not record delivery of the order notification");
}
