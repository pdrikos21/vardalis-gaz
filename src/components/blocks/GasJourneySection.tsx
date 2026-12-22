/**
 * Block "Διαδρομή του αερίου (3D)": οι σταθμοί με τα κείμενά τους (του CMS
 * ή τα έτοιμα) και η υπηρεσία κάθε σταθμού. Μόνο δημοσιευμένες υπηρεσίες
 * γίνονται links. Το φόντο είναι πάντα σκούρο (σαν μηχανολογικό σχέδιο).
 */
import React, { Suspense } from 'react'

import { GasJourneyLazy } from '@/components/site/GasJourneyLazy'
import { relationId } from '@/lib/catalog'
import { JOURNEY_STATIONS, type JourneyStationView, STATION_DEFAULTS } from '@/lib/gas-journey'
import { listServices } from '@/lib/get-content'
import { pathFor } from '@/lib/routes'
import type { GasJourneyBlock } from '@/payload-types'

export async function GasJourneySection({ block }: { block: GasJourneyBlock }) {
  const services = await listServices()
  const stations: JourneyStationView[] = JOURNEY_STATIONS.map((id) => {
    const own = block[id]
    const service = services.find((item) => item.id === relationId(own?.service)) ?? null
    return {
      id,
      title: own?.title?.trim() || STATION_DEFAULTS[id].title,
      text: own?.text?.trim() || STATION_DEFAULTS[id].text,
      service: service ? { title: service.title, href: pathFor('services', service.slug) } : null,
    }
  })

  // Δικό του Suspense: η υπόλοιπη σελίδα "ζωντανεύει" (hydration) χωρίς να
  // περιμένει να κατέβει ο κώδικας της διαδρομής.
  return (
    <Suspense fallback={null}>
      <GasJourneyLazy title={block.title} intro={block.intro} stations={stations} />
    </Suspense>
  )
}
