/**
 * Οδηγός σχεδίασης, 3D (/styleguide/3d, κύμα 10.4): οι δύο 3D ενότητες του
 * site σε μία σελίδα, ώστε το Lighthouse να μετρά τι κοστίζουν στο
 * άνοιγμα μιας σελίδας:
 *  - "Η διαδρομή του αερίου" (block του Page Builder),
 *  - ο υπολογιστής εξοικονόμησης με το "Δείτε τη διαφορά" από κάτω.
 *
 * Με ίδια αυστηρά όρια ταχύτητας με τις πραγματικές σελίδες: το three.js
 * πρέπει να ΜΗΝ κατεβαίνει με το άνοιγμα (μόνο με την πρώτη κίνηση του
 * επισκέπτη), και η σελίδα να μην "πηδάει" όσο φορτώνει. Κρυφή (noindex),
 * στατική: δεν ρωτά τη βάση (έτοιμα κείμενα και αρχικές τιμές).
 */
import type { Metadata } from 'next'
import React from 'react'

import { GasJourneyLazy } from '@/components/site/GasJourneyLazy'
import { SavingsCalculatorLazy } from '@/components/site/SavingsCalculatorLazy'
import { Section } from '@/components/ui'
import { JOURNEY_STATIONS, type JourneyStationView, STATION_DEFAULTS } from '@/lib/gas-journey'
import { DEFAULT_INPUT, DEFAULT_SAVINGS } from '@/lib/savings'

export const metadata: Metadata = {
  // Η κατάληξη " | Vardalis Gaz" μπαίνει από το layout.
  title: 'Οδηγός σχεδίασης: 3D',
  robots: { index: false, follow: false },
}

/** Οι σταθμοί με τα έτοιμα κείμενα (χωρίς υπηρεσίες: η σελίδα δεν ρωτά τη βάση). */
const STATIONS: JourneyStationView[] = JOURNEY_STATIONS.map((id) => ({
  id,
  ...STATION_DEFAULTS[id],
  service: null,
}))

export default function Styleguide3dPage() {
  return (
    <>
      <Section
        headingLevel="h1"
        title="Οδηγός σχεδίασης: 3D"
        intro="Οι 3D ενότητες του site, για έλεγχο ταχύτητας και προσβασιμότητας. Εσωτερική σελίδα, δεν εμφανίζεται στις μηχανές αναζήτησης."
        tone="white"
      >
        <p className="max-w-(--container-measure) text-steel">
          Κατεβείτε τη σελίδα: η 3D σκηνή κατεβαίνει μόνο όταν πλησιάσει η ενότητά της.
        </p>
      </Section>

      <GasJourneyLazy
        title="Από τον δρόμο ως το καλοριφέρ"
        intro="Κατεβείτε τη σελίδα και δείτε πώς φτάνει το φυσικό αέριο στο σπίτι σας, βήμα βήμα."
        stations={STATIONS}
      />

      <Section title="Πόσα θα γλιτώνατε;" tone="paper">
        <SavingsCalculatorLazy settings={DEFAULT_SAVINGS} initial={DEFAULT_INPUT} />
      </Section>
    </>
  )
}
