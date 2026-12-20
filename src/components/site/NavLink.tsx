'use client'

/**
 * Σύνδεσμος μενού: <Link> του Next.js για τις σελίδες του site, απλό <a> για
 * εξωτερικά sites. Σημειώνει την τρέχουσα σελίδα με aria-current="page", ώστε
 * να φαίνεται (και να ανακοινώνεται) πού βρίσκεται ο επισκέπτης.
 */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

import { isCurrentPath, isInternalHref } from '@/lib/links'

type NavLinkProps = {
  href: string
  newTab?: boolean
  className?: string
  onClick?: () => void
  children: React.ReactNode
}

export function NavLink({ href, newTab = false, className, onClick, children }: NavLinkProps) {
  const pathname = usePathname()
  const current = isCurrentPath(pathname, href)

  if (isInternalHref(href) && !newTab) {
    return (
      <Link
        href={href}
        className={className}
        aria-current={current ? 'page' : undefined}
        onClick={onClick}
      >
        {children}
      </Link>
    )
  }
  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}
