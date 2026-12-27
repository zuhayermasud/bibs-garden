'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fragment } from 'react'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * Site-wide trail from the current path, ruled off below like the big headings. `labels` maps a
 * path (`/garden`, `/garden/some-note`) to its display name; other segments show as written.
 */
const SiteBreadcrumb = ({ labels }: { labels: Record<string, string> }) => {
  // Non-Latin slugs arrive percent-encoded, while `labels` is keyed by the raw slug
  const segments = safeDecode(usePathname()).split('/').filter(Boolean)
  const crumbs = [
    { href: '/', label: 'about' },
    ...segments.map((segment, i) => {
      const href = `/${segments.slice(0, i + 1).join('/')}`
      return { href, label: labels[href] ?? segment }
    }),
  ]

  return (
    <header className="border-b border-border">
      <Breadcrumb className="px-6 py-4 md:px-10">
        <BreadcrumbList className="type-label">
          {crumbs.map(({ href, label }, i) => (
            <Fragment key={href}>
              {i > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
              <BreadcrumbItem className="min-w-0">
                {i === crumbs.length - 1 ? (
                  <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={href} />}>{label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}

export { SiteBreadcrumb }
