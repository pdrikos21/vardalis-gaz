'use client'
/**
 * Οι αριθμοί του block "Αριθμοί", με κίνηση "μέτρησης":
 * όταν ο επισκέπτης φτάσει στην ενότητα, κάθε αριθμός μετράει από το 0 ως
 * την τιμή του και η γραμμή διάστασης από κάτω "σχεδιάζεται" από τη μέση
 * προς τα άκρα, σαν σε μηχανολογικό σχέδιο.
 *
 * Σχεδιασμένο ώστε να μη χαλάει τίποτα:
 *  - Ο server στέλνει ΗΔΗ τις τελικές τιμές: χωρίς JavaScript, στη Google
 *    και στους αναγνώστες οθόνης φαίνονται κανονικά.
 *  - Κίνηση ΜΟΝΟ αν η ενότητα είναι ακόμα κάτω από την οθόνη: ό,τι φαίνεται
 *    ήδη δεν "ξαναμετράει" μπροστά στον επισκέπτη.
 *  - Όποιος έχει ζητήσει λιγότερη κίνηση (ρύθμιση συστήματος) δεν τη βλέπει.
 *  - Οι αριθμοί αλλάζουν απευθείας στο DOM (χωρίς re-render του React σε
 *    κάθε καρέ): ελαφρύ για τα αδύναμα κινητά.
 */
import React, { useEffect, useRef } from 'react'

import { Dimension } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'

export interface StatItem {
  value: number
  suffix: string | null
  label: string
}

/** Διάρκεια της μέτρησης (ms). */
const DURATION = 1400

/** Επιβράδυνση στο τέλος (ease-out cubic): ο αριθμός "κάθεται" στην τιμή του. */
const easeOut = (t: number) => 1 - (1 - t) ** 3

const columns: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
}

export function StatsCounter({ items }: { items: StatItem[] }) {
  const listRef = useRef<HTMLUListElement>(null)
  const valueRefs = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    const list = listRef.current
    if (!list || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Ήδη στην οθόνη: χωρίς κίνηση.
    const rect = list.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) return

    const write = (progress: number) => {
      items.forEach((item, index) => {
        const node = valueRefs.current[index]
        if (node) node.textContent = formatNumber(item.value * progress)
      })
    }
    // Αναμονή: αριθμοί στο 0 και γραμμές "μαζεμένες", μέχρι να φανεί η ενότητα.
    list.dataset.state = 'waiting'
    write(0)

    let frame = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        list.dataset.state = 'run'
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min((now - start) / DURATION, 1)
          write(easeOut(t))
          if (t < 1) frame = requestAnimationFrame(tick)
          else list.dataset.state = 'done'
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.35 },
    )
    observer.observe(list)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      // Αν το component φύγει στη μέση της κίνησης, οι τιμές μένουν σωστές.
      write(1)
    }
  }, [items])

  return (
    <ul
      ref={listRef}
      className={cn('group/stats grid gap-x-10 gap-y-12', columns[items.length] ?? columns[3])}
    >
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`}>
          <p className="font-heading text-[clamp(2.75rem,2rem+3vw,4rem)] leading-none text-pipe tabular-nums [font-variation-settings:var(--font-heading-axes)] in-[.on-night]:text-white">
            {/* Ο αριθμός που "μετράει" (κρυφός από αναγνώστες οθόνης)... */}
            <span aria-hidden ref={(node) => void (valueRefs.current[index] = node)}>
              {formatNumber(item.value)}
            </span>
            {item.suffix ? <span aria-hidden>{item.suffix}</span> : null}
            {/* ...και η τελική τιμή, μία φορά, για τους αναγνώστες οθόνης. */}
            <span className="sr-only">
              {formatNumber(item.value)}
              {item.suffix ?? ''}
            </span>
          </p>
          <Dimension
            label={item.label}
            className="mt-5"
            lineClassName="transition-transform duration-1000 ease-out group-data-[state=waiting]/stats:scale-x-0 motion-reduce:transition-none"
          />
        </li>
      ))}
    </ul>
  )
}
