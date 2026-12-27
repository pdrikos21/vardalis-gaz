/**
 * Block "Υπολογιστής εξοικονόμησης": ο υπολογιστής πετρέλαιο -> φυσικό
 * αέριο μέσα σε μια σελίδα. Οι τιμές έρχονται από το CMS (ίδιες παντού).
 * Αν η υπηρεσία του block δεν είναι δημοσιευμένη, η φόρμα ανοίγει χωρίς
 * προεπιλεγμένη υπηρεσία. Ο κώδικας του υπολογιστή κατεβαίνει μόνο σε
 * σελίδες με αυτό το block (SavingsCalculatorLazy).
 */
import React from 'react'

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
      {/* ΧΩΡΙΣ Suspense γύρω του: ο υπολογιστής είναι μέσα στο πρώτο HTML της */}
      {/* σελίδας (με Suspense θα ερχόταν αργότερα και η σελίδα θα "πηδούσε"). */}
      <SavingsCalculatorLazy
        settings={settings}
        initial={DEFAULT_INPUT}
        serviceSlug={service?.slug ?? null}
      />
    </Section>
  )
}
