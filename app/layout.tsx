import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { headers } from 'next/headers'
import { defaultLocale } from '@/i18n/config'
import { canonicalOrigin } from '@/lib/storefront-seo'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: canonicalOrigin(),
  title: 'Skraparätt | Plastskrapor från ScrapeRite',
  description: 'Plastskrapor och plastblad från ScrapeRite för glas, lack och andra känsliga ytor.',
  robots: { index: false, follow: false },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang={(await headers()).get('x-scraperite-locale') === 'en' ? 'en' : defaultLocale} suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
