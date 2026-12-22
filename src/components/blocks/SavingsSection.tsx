/**
 * Block "Υπολογιστής εξοικονόμησης": ο υπολογιστής πετρέλαιο -> φυσικό
 * αέριο μέσα σε μια σελίδα. Οι τιμές έρχονται από το CMS (ίδιες παντού).
 * Αν η υπηρεσία του block δεν είναι δημοσιευμένη, η φόρμα ανοίγει χωρίς
 * προεπιλεγμένη υπηρεσία. Ο κώδικας του υπολογιστή κατεβαίνει μόνο σε
 * σελίδες με αυτό το block (SavingsCalculatorLazy).
 */
import React, { Suspense } from 'react'

import { SavingsCalculatorLazy } from '@/components/site/SavingsCalculatorLazy'
import { Section } from '@/components/ui'
import { relationId } from '@/lib/catalog'
import { getSavingsSettings, listServices } from '@/lib/get-content'
import { DEFAULT_INPUT } from '@/lib/savings'
import type { SavingsBlock } from '@/payload-types'

export async function SavingsSection({ block, ruled }: { block: SavingsBlock; ruled: boolean }) {
  const [settings, services] = await Promise.all([getSavingsSettings(), listServices()])
  const serviceId = relationId(block.service)
  const service = services.find((item) => item.id === serviceId) ?? null

  return (
    <Section title={block.title} intro={block.intro || undefined} tone={block.tone} ruled={ruled}>
      {/* Δικό του Suspense: η υπόλοιπη σελίδα "ζωντανεύει" (hydration) χωρίς να */}
      {/* περιμένει να κατέβει ο κώδικας του υπολογιστή. */}
      <Suspense fallback={null}>
        <SavingsCalculatorLazy
          settings={settings}
          initial={DEFAULT_INPUT}
          serviceSlug={service?.slug ?? null}
        />
      </Suspense>
    </Section>
  )
}
