'use client'
/**
 * "Φόρτωσε μόνο αν το ζητήσει ο επισκέπτης": στη θέση ενός video ή χάρτη
 * από άλλο site (iframe) δείχνει πρώτα μια προεπισκόπηση με ένα κουμπί.
 * Μόνο με το πάτημα φορτώνει το iframe (π.χ. YouTube, OpenStreetMap).
 *
 * - Γρήγορη σελίδα: κανένα βαρύ script τρίτων στο πρώτο φόρτωμα.
 * - Ιδιωτικότητα (GDPR): ο πάροχος δεν μαθαίνει τίποτα για τον επισκέπτη
 *   πριν εκείνος το επιλέξει.
 * - Πληκτρολόγιο: μετά το πάτημα, το focus πηγαίνει στο iframe, ώστε το
 *   Tab να συνεχίζει από εκεί (π.χ. στα κουμπιά του player).
 */
import React, { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/cn'

export function ClickToLoad({
  src,
  title,
  allow,
  className,
  children,
}: {
  /** Η διεύθυνση του iframe (φορτώνει μόνο μετά το πάτημα). */
  src: string
  /** Περιγραφή του iframe για τους αναγνώστες οθόνης. */
  title: string
  /** Δικαιώματα του iframe (π.χ. autoplay για video). */
  allow?: string
  className?: string
  /**
   * Η προεπισκόπηση. Πρέπει να περιέχει ΕΝΑ <button data-load>: αυτό το
   * κουμπί φορτώνει το iframe.
   */
  children: React.ReactNode
}) {
  const [loaded, setLoaded] = useState(false)
  const frameRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    if (loaded) frameRef.current?.focus()
  }, [loaded])

  return (
    <div
      className={cn('relative overflow-hidden rounded-card', className)}
      onClick={(event) => {
        // Το πάτημα του κουμπιού (ή οποιουδήποτε στοιχείου μέσα του).
        if ((event.target as HTMLElement).closest('[data-load]')) setLoaded(true)
      }}
    >
      {loaded ? (
        <iframe
          ref={frameRef}
          src={src}
          title={title}
          allow={allow}
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        children
      )}
    </div>
  )
}
