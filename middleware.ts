import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { internalStorefrontPath, splitLocalePath } from '@/i18n/paths'
import { storefrontRedirect } from '@/lib/storefront-redirects'

function requestTarget(request: NextRequest) {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
  return {
    host: forwardedHost || request.headers.get('host') || request.nextUrl.host,
    protocol: forwardedProtocol ? `${forwardedProtocol.replace(/:$/, '')}:` : request.nextUrl.protocol,
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (/^\/(?:api|auth|_next|\.well-known)(?:\/|$)/.test(pathname)) return updateSession(request)

  const redirect = storefrontRedirect(requestTarget(request))
  if (redirect && (request.method === 'GET' || request.method === 'HEAD')) {
    return NextResponse.redirect(redirect.href, redirect.status)
  }
  if (/\.(?:xml|txt)$/i.test(pathname)) return NextResponse.next()

  const { lang, path } = splitLocalePath(pathname)
  const destination = request.nextUrl.clone()
  const internalPath = internalStorefrontPath(path)
  destination.pathname = internalPath === '/' ? `/${lang}` : `/${lang}${internalPath}`
  return updateSession(request, lang, destination.pathname === pathname ? undefined : destination.href)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|jpg|jpeg|gif|webp|avif|css|js|map|woff2?|pdf|json)$).*)',
  ],
}
