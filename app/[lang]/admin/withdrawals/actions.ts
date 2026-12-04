"use server";

import { revalidatePath } from "next/cache";
import { getStaffUser } from "@/lib/resellers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { notifyWithdrawal, withdrawalFields, type Withdrawal } from "@/lib/withdrawals";

export async function reviewWithdrawal(lang: "sv" | "en", id: string, form: FormData) {
  if (!await getStaffUser() || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return;
  const client = getSupabaseAdmin();
  if (form.get("action") === "notify") {
    const { data, error } = await client.from("withdrawal_requests").select(withdrawalFields).eq("id", id).single();
    if (error) throw new Error("Could not read the withdrawal");
    await notifyWithdrawal(data as Withdrawal);
  } else if (form.get("action") === "handled") {
    const { error } = await client.from("withdrawal_requests").update({ handled_at: new Date().toISOString() })
      .eq("id", id).is("handled_at", null);
    if (error) throw new Error("Could not update the withdrawal");
  }
  revalidatePath(`/${lang}/admin/withdrawals`);
}
