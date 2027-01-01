/**
 * Διαδρομή πλοήγησης (breadcrumbs): "Αρχική / Υπηρεσίες / Θέρμανση".
 *
 * - Ο επισκέπτης βλέπει πού βρίσκεται και ανεβαίνει επίπεδο με ένα πάτημα.
 * - Το τελευταίο βήμα είναι η τρέχουσα σελίδα (aria-current), χωρίς link.
 * - Τα διαχωριστικά είναι η λοξή "πινελιά" της γραμμής διάστασης (ταυτότητα)
 *   και είναι αόρατα στους αναγνώστες οθόνης.
 * - Μαζί δίνει και τα δομημένα δεδομένα BreadcrumbList για τη Google.
 */
import Link from 'next/link'
import React from 'react'

import { env } from '@/lib/env'
import { breadcrumbJsonLd, type Crumb } from '@/lib/structured-data'

import { JsonLd } from './JsonLd'

function Tick() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 10 10"
      width={10}
      height={10}
      className="mx-2.5 shrink-0 text-rule-strong"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
    >
      <path d="M2 8L8 2" />
    </svg>
  )
}

/**
 * Η διαδρομή (breadcrumbs). Με onNight (σκούρο hero) τα χρώματα γίνονται
 * ανοιχτά: το γκρι των συνδέσμων και το σκούρο της τρέχουσας σελίδας δεν
 * διαβάζονται σε σκούρο φόντο (αντίθεση WCAG 4.5:1).
 */
export function Breadcrumbs({ crumbs, onNight = false }: { crumbs: Crumb[]; onNight?: boolean }) {
  const muted = onNight ? 'text-steel-night' : 'text-steel'
  return (
    <>
      <nav aria-label="Διαδρομή" className="text-sm">
        <ol className={`flex flex-wrap items-center gap-y-1 ${muted}`}>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1
            return (
              <li key={crumb.href} className="flex items-center">
                {index > 0 ? <Tick /> : null}
                {last ? (
                  <span
                    aria-current="page"
                    className={onNight ? 'font-semibold text-white' : 'font-semibold text-night'}
                  >
                    {crumb.label}
                  </span>
                ) : (
                  <Link href={crumb.href} className={`${muted} no-underline hover:underline`}>
                    {crumb.label}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(crumbs, env.SITE_URL)} />
    </>
  )
}
