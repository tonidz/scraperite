import { localizedPath } from "@/i18n/paths";

export function parseGuestDestination(value: unknown) {
  return value === "resellers" || value === "reseller-application" ? value : undefined;
}

export type GuestDestination = ReturnType<typeof parseGuestDestination>;

export function guestDestinationPath(lang: string, destination: GuestDestination) {
  const path = destination === "reseller-application" ? "/resellers"
    : destination === "resellers" ? "/resellers/login" : "/orders";
  return localizedPath(lang, path);
}
