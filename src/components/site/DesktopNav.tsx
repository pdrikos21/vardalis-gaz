'use client'

/**
 * Κύριο μενού για οθόνες από 1024px (lg). Στα μικρότερα το κρύβει και
 * αναλαμβάνει το MobileMenu.
 *
 * Υπομενού με το μοτίβο "disclosure" (WAI-ARIA): ένα κουμπί με aria-expanded
 * ανοίγει και κλείνει τη λίστα. Ανοίγει με κλικ ή Enter/Space, ΟΧΙ με hover:
 * έτσι δουλεύει ίδια με ποντίκι, αφή και πληκτρολόγιο, και δεν ανοίγει κατά
 * λάθος όταν περνά ο δείκτης από πάνω.
 * Κλείνει με Esc (το focus γυρνά στο κουμπί), με κλικ έξω από το μενού και
 * όταν επιλεγεί σύνδεσμος.
 */
import React, { useEffect, useId, useRef, useState } from 'react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { NavItem } from '@/lib/site-chrome'

import { NavLink } from './NavLink'

/** Στυλ των επιλογών του μενού (κοινό για links και κουμπιά υπομενού). */
const itemClasses =
  'inline-flex min-h-11 items-center gap-1 rounded-control px-3 font-semibold whitespace-nowrap text-night ' +
  'no-underline hover:bg-paper aria-[current=page]:text-pipe ' +
  // Η τρέχουσα σελίδα: πράσινη γραμμή στη βάση, όπως η γραμμή στάθμης ενός μετρητή.
  'aria-[current=page]:shadow-[inset_0_-2px_0_var(--color-meter)]'

export function DesktopNav({ items, className }: { items: NavItem[]; className?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const baseId = useId().replace(/:/g, '')

  // Όσο είναι ανοιχτό ένα υπομενού: κλείσιμο με Esc και με κλικ έξω από το μενού.
  useEffect(() => {
    if (openIndex === null) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      buttonRefs.current[openIndex]?.focus()
      setOpenIndex(null)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenIndex(null)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [openIndex])

  if (items.length === 0) return null

  return (
    <nav ref={navRef} aria-label="Κύριο μενού" className={className}>
      <ul className="flex items-center gap-1">
        {items.map((item, index) => {
          const isOpen = openIndex === index
          const submenuId = `${baseId}-submenu-${index}`

          if (item.children.length === 0 && item.href) {
            return (
              <li key={`${item.label}-${index}`}>
                <NavLink href={item.href} newTab={item.newTab} className={itemClasses}>
                  {item.label}
                </NavLink>
              </li>
            )
          }

          return (
            <li key={`${item.label}-${index}`} className="relative">
              <div className="flex items-center">
                {/* Αν η επιλογή έχει δική της σελίδα, ο τίτλος είναι link και
                    δίπλα του ένα μικρό κουμπί για το υπομενού. */}
                {item.href ? (
                  <NavLink
                    href={item.href}
                    newTab={item.newTab}
                    className={cn(itemClasses, 'pr-1.5')}
                  >
                    {item.label}
                  </NavLink>
                ) : null}
                <button
                  ref={(el) => {
                    buttonRefs.current[index] = el
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? submenuId : undefined}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className={cn(itemClasses, item.href && 'px-1.5')}
                >
                  {item.href ? <span className="sr-only">Υπομενού: {item.label}</span> : item.label}
                  <Icon
                    name="chevron"
                    size={18}
                    className={cn(
                      'shrink-0 transition-transform duration-150 ease-precise',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
              </div>

              {isOpen ? (
                <ul
                  id={submenuId}
                  className="absolute top-full left-0 z-50 mt-2 grid min-w-64 gap-0.5 rounded-card border border-rule bg-white p-2 shadow-float"
                >
                  {item.children.map((child, childIndex) => (
                    <li key={`${child.href}-${childIndex}`}>
                      <NavLink
                        href={child.href}
                        newTab={child.newTab}
                        onClick={() => setOpenIndex(null)}
                        className="flex min-h-11 items-center rounded-control px-3 text-night no-underline hover:bg-paper aria-[current=page]:font-semibold aria-[current=page]:text-pipe"
                      >
                        {child.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
