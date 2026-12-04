import { guestDestinationPath, parseGuestDestination } from "@/lib/guest-order-destination";
import { localizedPath } from "@/i18n/paths";
import { NextRequest, NextResponse } from "next/server";
import { guestCookieOptions, guestLinkCookie, guestOrderOrigin, parseGuestToken } from "@/lib/guest-orders";

export async function GET(request: NextRequest, { params: routeParams }: { params: Promise<{ lang: string }> }) {
  const params = await routeParams;
  const path = localizedPath(params.lang, "/orders");
  const destination = parseGuestDestination(request.nextUrl.searchParams.get("destination"));
  const confirm = `${path}/confirm${destination ? `?destination=${destination}` : ""}`;
  const target = guestDestinationPath(params.lang, destination);
  const token = parseGuestToken(request.nextUrl.searchParams.get("token"));
  const response = NextResponse.redirect(
    new URL(token ? confirm : `${target}?state=expired`, guestOrderOrigin()),
    { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } },
  );
  if (token) {
    response.cookies.set(guestLinkCookie, token, { ...guestCookieOptions, path, maxAge: 5 * 60 });
  }
  return response;
}
