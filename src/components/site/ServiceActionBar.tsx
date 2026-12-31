/**
 * Σταθερή μπάρα "Κλήση / Προσφορά" στο κάτω μέρος της οθόνης, μόνο στο
 * κινητό (έως 767 px), στις σελίδες υπηρεσιών (κύμα 9.11). Ο επισκέπτης
 * που διαβάζει μια υπηρεσία έχει πάντα ένα πάτημα μακριά την κλήση ή την
 * αίτηση προσφοράς.
 *
 * - Τα κουμπιά είναι 44 px ύψος (στόχος αφής) και μοιράζονται το πλάτος.
 * - Το κάτω περιθώριο υπολογίζει το safe-area-inset-bottom (π.χ. η γραμμή
 *   του iPhone), και η σελίδα αφήνει ισόποσο κενό στο τέλος της
 *   (styles.css, body:has([data-service-action-bar])), ώστε η μπάρα να μην
 *   κρύβει το footer.
 * - Περιοχή με όνομα (aside): ο αναγνώστης οθόνης τη βρίσκει στη λίστα
 *   περιοχών της σελίδας.
 */
import React from 'react'

import { ButtonLink } from '@/components/ui'
import type { SiteChrome } from '@/lib/site-chrome'

export function ServiceActionBar({
  phone,
  quoteHref,
}: {
  phone: SiteChrome['phone']
  quoteHref: string
}) {
  return (
    <aside
      aria-label="Κλήση και προσφορά"
      data-service-action-bar=""
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="flex gap-3">
        {phone ? (
          <ButtonLink
            href={phone.href}
            variant="secondary"
            icon="phone"
            className="flex-1"
            aria-label={`Κλήση ${phone.display}`}
          >
            Κλήση
          </ButtonLink>
        ) : null}
        <ButtonLink href={quoteHref} variant="accent" className="flex-1">
          Προσφορά
        </ButtonLink>
      </div>
    </aside>
  )
}
