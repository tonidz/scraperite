import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { ValidLocale } from "@/i18n/config";
import { localizedPath, splitLocalePath } from "@/i18n/paths";

export async function updateSession(request: NextRequest, lang?: ValidLocale, destination?: string) {
  function makeResponse() {
    const headers = new Headers(request.headers);
    if (lang) headers.set("x-scraperite-locale", lang);
    const options = { request: { headers } };
    return destination ? NextResponse.rewrite(destination, options) : NextResponse.next(options);
  }
  let supabaseResponse = makeResponse();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = makeResponse();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const route = splitLocalePath(request.nextUrl.pathname);
  if (!user && route.path === "/resellers/welcome") {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(route.lang, "/login");
    const response = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  }

  return supabaseResponse;
}
