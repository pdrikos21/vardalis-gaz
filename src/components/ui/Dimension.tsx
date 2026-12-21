/**
 * Γραμμή διάστασης, όπως στα μηχανολογικά σχέδια: βοηθητικές γραμμές στις
 * άκρες, λοξές "πινελιές" (architectural ticks) στα σημεία μέτρησης και η
 * τιμή στη μέση. Είναι το χαρακτηριστικό στοιχείο της ταυτότητας: δείχνει
 * ακρίβεια και τεχνική γνώση, χωρίς να φωνάζει.
 *
 * Χρήση: ως διαχωριστικό με νόημα, π.χ. "Από το 1998", "24 ώρες, 7 ημέρες",
 * "12 περιοχές εξυπηρέτησης". Χωρίς label είναι απλό διακοσμητικό.
 *
 * Οι γραμμές είναι αόρατες στους αναγνώστες οθόνης. Το label διαβάζεται
 * κανονικά, σαν απλό κείμενο.
 */
import React from 'react'

import { cn } from '@/lib/cn'

/** Το άκρο της διάστασης: κάθετη βοηθητική γραμμή και λοξή πινελιά 45 μοιρών. */
function End() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 14 18"
      width={14}
      height={18}
      className="shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="square"
    >
      <path d="M7 0v18" strokeWidth={1} />
      <path d="M3 13L11 5" strokeWidth={1.75} />
    </svg>
  )
}

export function Dimension({
  label,
  className,
  lineClassName,
}: {
  label?: React.ReactNode
  className?: string
  /** Κλάσεις για τις γραμμές (π.χ. κίνηση "σχεδίασης" στο block Αριθμοί). */
  lineClassName?: string
}) {
  // Η γραμμή διάστασης ενώνει τα δύο άκρα: πατά 7px μέσα στο καθένα,
  // ώστε να ξεκινά ακριβώς από τη βοηθητική γραμμή.
  // Οι γραμμές "μεγαλώνουν" από την τιμή προς τα άκρα (transform-origin),
  // αν κάποιο στοιχείο τις κινήσει με scale.
  const line = cn('h-px flex-1 bg-current', lineClassName)

  return (
    <div
      className={cn(
        'flex items-center text-rule-strong in-[.on-night]:text-steel-night',
        className,
      )}
    >
      <End />
      {label ? (
        <>
          <span aria-hidden className={cn(line, '-ml-[7px] origin-right')} />
          <span className="shrink-0 px-3 text-sm font-semibold text-steel tabular-nums in-[.on-night]:text-steel-night">
            {label}
          </span>
          <span aria-hidden className={cn(line, '-mr-[7px] origin-left')} />
        </>
      ) : (
        <span aria-hidden className={cn(line, '-mx-[7px]')} />
      )}
      <End />
    </div>
  )
}
