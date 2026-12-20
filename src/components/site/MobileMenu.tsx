'use client'

/**
 * Μενού για κινητά και tablet (κάτω από 1024px): το κουμπί "Μενού" και η
 * λογική ανοίγματος/κλεισίματος. Το ίδιο το πάνελ είναι στο MobileMenuPanel.
 *
 * - Το κουμπί δηλώνει την κατάσταση (aria-expanded) στους αναγνώστες οθόνης.
 * - Κλείνει με το ίδιο κουμπί, με Esc (το focus γυρνά στο κουμπί), όταν
 *   επιλεγεί σύνδεσμος, όταν αλλάξει η σελίδα και όταν η οθόνη μεγαλώσει
 *   πάνω από 1024px. Όσο είναι ανοιχτό, η σελίδα από κάτω δεν κυλά.
 * - Το πάνελ (μαζί με τη βιβλιοθήκη κίνησης) φορτώνεται μόνο όταν χρειαστεί:
 *   αρχίζει να κατεβαίνει μόλις το δάχτυλο ή το ποντίκι ακουμπήσει το κουμπί,
 *   οπότε είναι συνήθως έτοιμο πριν ολοκληρωθεί το πάτημα.
 */
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/ui'
import type { SiteChrome } from '@/lib/site-chrome'

const loadPanel = () => import('./MobileMenuPanel')
// ssr: false: το πάνελ υπάρχει μόνο στον browser, και μόνο αφού ζητηθεί.
const MobileMenuPanel = dynamic(loadPanel, { ssr: false })

const PANEL_ID = 'mobile-menu'

type MobileMenuProps = Pick<SiteChrome, 'nav' | 'cta' | 'phone' | 'emergency'> & {
  className?: string
}

export function MobileMenu({ nav, cta, phone, emergency, className }: MobileMenuProps) {
  const pathname = usePathname()
  // Το μενού είναι ανοιχτό μόνο για τη σελίδα στην οποία άνοιξε: αν αλλάξει
  // η σελίδα, κλείνει μόνο του (χωρίς επιπλέον κώδικα).
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  // Έχει ανοίξει έστω μία φορά; Μόνο τότε υπάρχει το πάνελ στη σελίδα.
  const [used, setUsed] = useState(false)
  // Πού τελειώνει το header: εκεί ξεκινά το πάνελ.
  const [top, setTop] = useState(0)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const close = () => setOpenOn(null)

  const toggle = () => {
    if (open) return close()
    const header = buttonRef.current?.closest('header')
    setTop(header ? Math.round(header.getBoundingClientRect().bottom) : 0)
    setUsed(true)
    setOpenOn(pathname)
  }

  // Όσο είναι ανοιχτό: Esc, μεγάλη οθόνη και κλείδωμα του scroll της σελίδας.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenOn(null)
      buttonRef.current?.focus()
    }
    const desktop = window.matchMedia('(min-width: 64rem)')
    const onResize = () => {
      if (desktop.matches) setOpenOn(null)
    }
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = 'hidden'

    document.addEventListener('keydown', onKeyDown)
    desktop.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', onResize)
      root.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        onClick={toggle}
        // Προφόρτωση του πάνελ μόλις ο χρήστης "πλησιάσει" το κουμπί.
        onPointerDown={loadPanel}
        onFocus={loadPanel}
        className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold text-night hover:bg-paper"
      >
        <Icon name={open ? 'close' : 'menu'} size={24} />
        {/* Σε πολύ στενές οθόνες μόνο το εικονίδιο (το κείμενο μένει για τους αναγνώστες οθόνης). */}
        <span className="sr-only min-[400px]:not-sr-only">{open ? 'Κλείσιμο' : 'Μενού'}</span>
      </button>

      {used ? (
        <MobileMenuPanel
          id={PANEL_ID}
          open={open}
          top={top}
          onNavigate={close}
          nav={nav}
          cta={cta}
          phone={phone}
          emergency={emergency}
        />
      ) : null}
    </div>
  )
}
