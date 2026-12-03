import { localizedPath } from "@/i18n/paths";
import { NextResponse } from "next/server";
import { guestCookieOptions, hashGuestToken, parseGuestToken } from "@/lib/guest-orders";
import { notifyWithdrawal, readWithdrawalReceipt, withdrawalCookie, withdrawalFields, withdrawalProof, type Withdrawal } from "@/lib/withdrawals";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { validators } from "@/lib/utils/validation";
import type { ValidLocale } from "@/i18n/config";

const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET() {
  const row = await readWithdrawalReceipt();
  if (!row) return new NextResponse(null, { status: 404, headers: noStore });
  return new NextResponse(withdrawalProof(row).text, { headers: {
    ...noStore,
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Disposition": 'attachment; filename="scraperite-withdrawal.txt"',
  } });
}

export async function POST(request: Request, { params: routeParams }: { params: Promise<{ lang: ValidLocale }> }) {
  const params = await routeParams;
  const lang = params.lang === "en" ? "en" : "sv";
  const url = new URL(request.url);
  const redirect = (state: string) => NextResponse.redirect(new URL(localizedPath(lang, `/withdrawal?${state}`), url), 303);
  if (request.headers.get("origin") !== url.origin) {
    return new NextResponse(null, { status: 403, headers: noStore });
  }
  const form = await request.formData().catch(() => null);
  const field = (key: string) => {
    const value = form?.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const token = parseGuestToken(field("request"));
  const email = field("email").toLowerCase();
  const name = field("name");
  const order = field("order");
  const items = field("items");
  const method = field("method");
  if (!token || !name || name.length > 160 || !order || order.length > 220 || !items || items.length > 1600 ||
      !["email", "download"].includes(method) || (method === "email" && !email) ||
      (email && (email.length > 254 || !validators.email(email).isValid))) return redirect("error=input");

  const client = getSupabaseAdmin();
  const receiptHash = hashGuestToken(token);
  const { error: saveError } = await client.from("withdrawal_requests").upsert({
    receipt_hash: receiptHash, lang, customer_name: name, customer_email: email || null,
    order_reference: order, items, proof_method: method,
  }, { onConflict: "receipt_hash", ignoreDuplicates: true });
  if (saveError) return redirect("error=unavailable");
  const { data, error } = await client.from("withdrawal_requests").select(withdrawalFields)
    .eq("receipt_hash", receiptHash).single();
  if (error) return redirect("error=unavailable");

  const row = data as Withdrawal;
  await notifyWithdrawal(row).catch(() => {
    console.error("Could not deliver a ScrapeRite withdrawal notification");
  });
  const response = redirect("received=1");
  response.headers.set("Cache-Control", noStore["Cache-Control"]);
  response.cookies.set(withdrawalCookie, token, { ...guestCookieOptions, path: localizedPath(lang, "/withdrawal"), maxAge: 15 * 60 });
  return response;
}
