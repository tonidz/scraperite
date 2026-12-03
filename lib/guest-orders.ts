import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const guestSessionCookie = "scraperite_guest_orders";
export const guestLinkCookie = "scraperite_order_link";

export function guestOrderOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://scraperite.se");
  const url = new URL(configured);
  if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("The order portal needs an HTTPS site URL");
  }
  return url.origin;
}

export const guestCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export function parseGuestToken(value: unknown) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}

export function makeGuestToken() {
  return randomBytes(32).toString("base64url");
}

export function hashGuestToken(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function guestSessionHash() {
  const token = parseGuestToken((await cookies()).get(guestSessionCookie)?.value);
  return token ? hashGuestToken(token) : null;
}

export type GuestOrder = {
  id: string;
  reference: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  items: { name: string; quantity: number; total: number }[];
  total: number;
  currency: string;
  status: string;
  payment_status: string;
  tracking_number: string | null;
  created_at: string;
};

export async function readGuestOrders(sessionHash: string, orderId?: string, offset = 0) {
  const { data, error } = await getSupabaseAdmin().rpc("read_guest_orders", {
    p_session_hash: sessionHash,
    p_order_id: orderId ?? null,
    p_offset: offset,
  });
  if (error) throw new Error("Could not read guest orders");
  return data as GuestOrder[];
}
