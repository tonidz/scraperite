import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { splitLocalePath } from '@/i18n/paths'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (/^\/(?:api|auth|_next|\.well-known)(?:\/|$)/.test(pathname)) return updateSession(request)

  const { lang, path, prefixed } = splitLocalePath(pathname)
  const destination = request.nextUrl.clone()
  if (lang === 'sv' && prefixed && (request.method === 'GET' || request.method === 'HEAD')) {
    destination.pathname = path
    return NextResponse.redirect(destination, 308)
  }

  if (!prefixed) destination.pathname = path === '/' ? '/sv' : '/sv' + path
  return updateSession(request, lang, prefixed ? undefined : destination.href)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|jpg|jpeg|gif|webp|avif|css|js|map|woff2?|xml|txt|pdf|json)$).*)',
  ],
}
