import { localizedPath } from "@/i18n/paths";
import { NextRequest, NextResponse } from "next/server";
import { guestCookieOptions, guestOrderOrigin } from "@/lib/guest-orders";
import { STAFF_LINK_COOKIE, STAFF_LINK_SECONDS, validStaffToken } from "@/lib/staff-sign-in";

export async function GET(request: NextRequest, { params: routeParams }: { params: Promise<{ lang: string }> }) {
  const params = await routeParams;
  const path = localizedPath(params.lang, "/staff-login");
  const token = request.nextUrl.searchParams.get("token");
  const response = NextResponse.redirect(new URL(`${path}?state=${validStaffToken(token) ? "confirm" : "expired"}`, guestOrderOrigin()), {
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
  if (validStaffToken(token)) response.cookies.set(STAFF_LINK_COOKIE, token, { ...guestCookieOptions, path, maxAge: STAFF_LINK_SECONDS });
  return response;
}
