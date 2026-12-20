'use client'

/**
 * Το πάνελ του μενού για κινητά (το ανοίγει/κλείνει το MobileMenu).
 *
 * Είναι ξεχωριστό αρχείο για ΤΑΧΥΤΗΤΑ: μαζί του φορτώνεται το Motion (η
 * βιβλιοθήκη κίνησης, ~45 KB). Το MobileMenu το φέρνει μόνο τη στιγμή που
 * ο επισκέπτης πάει να ανοίξει το μενού, όχι με την πρώτη φόρτωση της σελίδας.
 *
 * Κίνηση: απαλό "γλίστρημα" 200ms στο άνοιγμα και στο κλείσιμο. Όποιος έχει
 * ζητήσει λιγότερη κίνηση από το λειτουργικό (prefers-reduced-motion) δεν τη
 * βλέπει. Από το Motion φορτώνεται μόνο ό,τι χρειάζεται (LazyMotion).
 */
import { AnimatePresence, domAnimation, LazyMotion, m, MotionConfig } from 'motion/react'
import React from 'react'

import { ButtonLink } from '@/components/ui'
import { ease } from '@/design/tokens'
import { cn } from '@/lib/cn'
import type { SiteChrome } from '@/lib/site-chrome'

import { NavLink } from './NavLink'

/** Η καμπύλη κίνησης των tokens ("precise"), σε μορφή που καταλαβαίνει το Motion. */
const PRECISE = ease.precise
  .replace(/^cubic-bezier\(|\)$/g, '')
  .split(',')
  .map(Number) as [number, number, number, number]

/** Στυλ των επιλογών του μενού στο κινητό: μεγάλα, εύκολα στο πάτημα. */
const linkClasses =
  'flex min-h-12 items-center text-lg font-semibold text-night no-underline ' +
  'aria-[current=page]:text-pipe aria-[current=page]:underline aria-[current=page]:decoration-meter aria-[current=page]:decoration-2'

export type MobileMenuPanelProps = Pick<SiteChrome, 'nav' | 'cta' | 'phone' | 'emergency'> & {
  id: string
  open: boolean
  /** Πού τελειώνει το header (px από την κορυφή της οθόνης): εκεί ξεκινά το πάνελ. */
  top: number
  /** Καλείται όταν πατηθεί σύνδεσμος (το μενού κλείνει). */
  onNavigate: () => void
}

export default function MobileMenuPanel({
  id,
  open,
  top,
  onNavigate,
  nav,
  cta,
  phone,
  emergency,
}: MobileMenuPanelProps) {
  // Πάτημα σε οποιονδήποτε σύνδεσμο του πάνελ κλείνει το μενού.
  const onClick = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest('a')) onNavigate()
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {open ? (
            <m.div
              key="mobile-menu"
              id={id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: PRECISE }}
              style={{ top }}
              onClick={onClick}
              className="fixed inset-x-0 bottom-0 z-40 overflow-y-auto overscroll-contain border-t border-rule bg-white"
            >
              <div className="mx-auto max-w-(--container-page) px-5 pt-4 pb-10 sm:px-8">
                {nav.length > 0 ? (
                  <nav aria-label="Κύριο μενού">
                    <ul className="divide-y divide-rule">
                      {nav.map((item, index) => (
                        <li key={`${item.label}-${index}`} className="py-2">
                          {item.href ? (
                            <NavLink href={item.href} newTab={item.newTab} className={linkClasses}>
                              {item.label}
                            </NavLink>
                          ) : (
                            <p className="flex min-h-12 items-center text-lg font-semibold text-steel">
                              {item.label}
                            </p>
                          )}
                          {/* Τα υπομενού είναι πάντα ανοιχτά: στο κινητό δεν θέλουμε
                              πάτημα πάνω σε πάτημα. */}
                          {item.children.length > 0 ? (
                            <ul className="mb-2 ml-4 border-l border-rule pl-4">
                              {item.children.map((child, childIndex) => (
                                <li key={`${child.href}-${childIndex}`}>
                                  <NavLink
                                    href={child.href}
                                    newTab={child.newTab}
                                    className={cn(linkClasses, 'min-h-11 text-base font-normal')}
                                  >
                                    {child.label}
                                  </NavLink>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : null}

                <div className="mt-8 grid gap-3">
                  {cta ? (
                    <ButtonLink href={cta.href} variant="accent" size="lg" external={cta.newTab}>
                      {cta.label}
                    </ButtonLink>
                  ) : null}
                  {phone ? (
                    <ButtonLink href={phone.href} variant="secondary" size="lg" icon="phone">
                      Κλήση {phone.display}
                    </ButtonLink>
                  ) : null}
                  {emergency ? (
                    <ButtonLink href={emergency.href} variant="emergency" size="lg" icon="phone">
                      Βλάβες 24/7: {emergency.display}
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            </m.div>
          ) : null}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  )
}
