'use client'

/**
 * "Ανοιχτά τώρα, έως 17:00" / "Κλειστά, ανοίγουμε αύριο στις 08:00".
 *
 * Υπολογίζεται στον BROWSER, με την τρέχουσα ώρα, και ανανεώνεται μόνο του
 * κάθε λεπτό. Αν υπολογιζόταν στον server, θα έμενε "παγωμένο" στην cache.
 * Η ώρα είναι πάντα ώρα Ελλάδας (lib/openingHours.ts), όπου κι αν βρίσκεται
 * ο επισκέπτης.
 *
 * Στο πρώτο HTML (server) δεν δείχνει τίποτα, ώστε server και browser να
 * συμφωνούν (χωρίς σφάλμα hydration). Η κατάσταση εμφανίζεται αμέσως μετά.
 */
import React, { useSyncExternalStore } from 'react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import { describeOpenStatus, openStatus, type OpeningHoursRow } from '@/lib/openingHours'

/** Ειδοποιεί το React κάθε 30 δευτερόλεπτα, για να ελέγξει αν άλλαξε το λεπτό. */
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 30_000)
  return () => clearInterval(timer)
}

/** Το τρέχον λεπτό (ίδια τιμή μέσα στο ίδιο λεπτό, άρα καμία περιττή απόδοση). */
const currentMinute = () => Math.floor(Date.now() / 60_000)
/** Στον server: "άγνωστη ώρα". */
const serverMinute = () => null

export function OpenStatus({ hours }: { hours: OpeningHoursRow[] }) {
  const minute = useSyncExternalStore(subscribe, currentMinute, serverMinute)
  const status = minute === null ? null : openStatus(hours, new Date(minute * 60_000))

  if (!status) return <span />

  const { short, detail } = describeOpenStatus(status)
  return (
    <p className="flex items-center gap-2" data-open={status.open}>
      <Icon name="clock" size={18} className="shrink-0 text-steel-night" />
      {/* Τελεία κατάστασης: πράσινη όταν είναι ανοιχτά (το κείμενο το λέει ήδη). */}
      <span
        aria-hidden
        className={cn('size-2 shrink-0 rounded-full', status.open ? 'bg-meter' : 'bg-steel')}
      />
      <span>
        <span className="font-semibold">{short}</span>
        {detail ? <span className="hidden sm:inline">, {detail}</span> : null}
      </span>
    </p>
  )
}
