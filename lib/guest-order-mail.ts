import { localizedPath } from "@/i18n/paths";
import type { ValidLocale } from "@/i18n/config";
import { EmailService } from "@/lib/email-service";
import type { GuestDestination } from "@/lib/guest-order-destination";
import { guestOrderOrigin, hashGuestToken } from "@/lib/guest-orders";
import { buildScraperiteEmail } from "@/lib/scraperite-emails";

export function validGuestEmail(email: string) {
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z0-9-]+$/.test(email);
}

export function sendGuestOrderLink(lang: ValidLocale, email: string, token: string, destination?: GuestDestination) {
  const link = new URL(localizedPath(lang, "/orders/link"), guestOrderOrigin());
  link.searchParams.set("token", token);
  if (destination) link.searchParams.set("destination", destination);
  const message = buildScraperiteEmail({ event: "sign-in", lang, link: link.href, resellerApplication: destination === "reseller-application" });
  return EmailService.sendTransactionalEmail({ to: email, ...message }, "sign-in-" + hashGuestToken(token));
}
