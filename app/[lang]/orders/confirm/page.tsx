import { guestDestinationPath, parseGuestDestination } from "@/lib/guest-order-destination";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { guestLinkCookie, parseGuestToken } from "@/lib/guest-orders";
import { OrderLogin } from "../order-login";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function ConfirmOrderLink({ params: routeParams, searchParams: routeSearchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ destination?: string }>;
}) {
  const params = await routeParams;
  const searchParams = await routeSearchParams;
  const lang = params.lang === "en" ? "en" : "sv";
  const destination = parseGuestDestination(searchParams.destination);
  if (!parseGuestToken((await cookies()).get(guestLinkCookie)?.value)) {
    redirect(`${guestDestinationPath(lang, destination)}?state=expired`);
  }
  return <OrderLogin lang={lang} confirm destination={destination} />;
}
