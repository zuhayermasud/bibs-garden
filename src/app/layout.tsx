import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import localFont from 'next/font/local'

import { SiteBreadcrumb } from '@/components/site-breadcrumb'
import { breadcrumbLabels } from '@/lib/garden'
import { pageMetadata } from '@/lib/metadata'
import { AUTHOR, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const skiperCustom = localFont({
  src: './fonts/skiper-custom.woff',
  variable: '--font-skiper-custom',
})

/**
 * Runs before paint so the page never flashes the wrong theme. A saved choice (localStorage.theme,
 * 'light' or 'dark') wins; otherwise it follows the system setting, including live changes.
 */
const themeScript = `(() => {
  const root = document.documentElement
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    let saved = null
    try { saved = localStorage.theme } catch {}
    root.classList.toggle('dark', saved ? saved === 'dark' : system.matches)
  }
  apply()
  system.addEventListener('change', apply)
})()`

export const metadata: Metadata = {
  ...pageMetadata({ path: '/' }),
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR, url: SITE_URL }],
  creator: AUTHOR,
}

// Let the page run under Safari's floating toolbar; the footer pads itself by the safe-area inset.
// color-scheme comes from globals.css, where it follows the active theme.
export const viewport: Viewport = {
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // The theme script adds `dark` to <html> before hydration
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${skiperCustom.variable} h-full antialiased`}
    >
      <head>
        {/* A plain blocking script: next/script's beforeInteractive queues inline code until the
            Next runtime loads, which is after first paint */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteBreadcrumb labels={breadcrumbLabels()} />
        {children}
      </body>
    </html>
  )
}
