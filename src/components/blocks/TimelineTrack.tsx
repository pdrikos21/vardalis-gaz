'use client'

/**
 * Η "ζωντανή" γραμμή του χρονολογίου (κύμα 9.14): καθώς ο επισκέπτης
 * κατεβαίνει, η γραμμή σχεδιάζεται ως τον σταθμό που φτάνει στη μέση της
 * οθόνης, και κάθε σταθμός που "περνά" ανάβει (data-reached).
 *
 * Μόνο CSS μεταβλητές και ένα data attribute: χωρίς React σε κάθε scroll.
 * Με μειωμένη κίνηση (ή χωρίς JavaScript) η γραμμή είναι ολόκληρη από την
 * αρχή και όλοι οι σταθμοί ανοιχτοί.
 */
import React, { useEffect, useRef } from 'react'

export function TimelineTrack({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const ref = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = ref.current
    if (!list) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    list.dataset.animated = ''
    let frame = 0
    const update = () => {
      frame = 0
      const horizontal = window.matchMedia('(min-width: 1024px)').matches
      const rect = list.getBoundingClientRect()
      // Πόσο έχει περάσει η μέση της οθόνης μέσα από τη λίστα (0 έως 1).
      const middle = window.innerHeight * (horizontal ? 0.7 : 0.6)
      const progress = horizontal
        ? Math.min(1, Math.max(0, (middle - rect.top) / Math.max(1, rect.height * 0.9)))
        : Math.min(1, Math.max(0, (middle - rect.top) / Math.max(1, rect.height)))
      list.style.setProperty('--progress', progress.toFixed(3))
      const stations = list.querySelectorAll<HTMLElement>(':scope > li.timeline-station')
      stations.forEach((station, index) => {
        const at = stations.length > 1 ? index / (stations.length - 1) : 0
        station.toggleAttribute('data-reached', progress >= at - 0.001)
      })
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <ol ref={ref} className={className} style={{ '--progress': 1 } as React.CSSProperties}>
      {children}
    </ol>
  )
}
