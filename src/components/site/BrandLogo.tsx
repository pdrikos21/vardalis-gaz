/**
 * Το λογότυπο Vardalis Gaz (κύμα 9.14), ως inline SVG: ευκρινές σε κάθε
 * οθόνη, χωρίς αρχείο για κατέβασμα, με σταθερές διαστάσεις (καμία
 * μετατόπιση της σελίδας).
 *
 * Παραλλαγές:
 *  - horizontal: "V" με φλόγα και όνομα (header, footer),
 *  - primary:    και με τη γραμμή και το "Energy solutions",
 *  - symbol:     μόνο το "V" με τη φλόγα (μικρά σημεία).
 * Χρώμα: color (σε ανοιχτό φόντο) ή white (σε σκούρο: το header και το
 * footer διαλέγουν αυτόματα με βάση το φόντο τους).
 *
 * Η φλόγα "τρεμοπαίζει" διακριτικά όταν ο δείκτης περάσει από πάνω
 * (styles.css, .brand-flame). Όχι με μειωμένη κίνηση.
 */
import React, { useId } from 'react'

import { colors } from '@/design/tokens'
import { cn } from '@/lib/cn'

import {
  BRAND_FLAME_INNER,
  BRAND_FLAME_OUTER,
  BRAND_LINE,
  BRAND_SWOOSH,
  BRAND_TAGLINE,
  BRAND_V,
  BRAND_VIEWBOX,
  BRAND_WORD,
} from './brand-paths'

export type BrandVariant = keyof typeof BRAND_VIEWBOX

export function BrandLogo({
  variant = 'horizontal',
  tone = 'color',
  title = 'Vardalis Gaz',
  className,
}: {
  variant?: BrandVariant
  tone?: 'color' | 'white'
  /** Το όνομα για τους αναγνώστες οθόνης (null: διακοσμητικό, π.χ. δίπλα σε κείμενο). */
  title?: string | null
  className?: string
}) {
  const gradientId = `${useId().replace(/:/g, '')}-line`
  const viewBox = BRAND_VIEWBOX[variant]
  const ink = tone === 'white' ? colors.white : colors.pipe
  const flameInner = tone === 'white' ? colors.white : colors.pipe
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox.join(' ')}
      className={cn('brand-logo block', className)}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
      data-brand-logo={variant}
    >
      <path d={BRAND_V} fill={ink} />
      {variant !== 'symbol' ? <path d={BRAND_SWOOSH} fill={ink} /> : null}
      <g className="brand-flame">
        <path d={BRAND_FLAME_OUTER} fill={colors.meter} />
        <path d={BRAND_FLAME_INNER} fill={flameInner} />
      </g>
      {variant !== 'symbol' ? <path d={BRAND_WORD} fill={ink} /> : null}
      {variant === 'primary' ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="1">
              <stop offset="0" stopColor={colors.meter} stopOpacity="0" />
              <stop offset="0.35" stopColor={colors.meter} />
              <stop offset="1" stopColor={colors.meter} />
            </linearGradient>
          </defs>
          <rect
            x={BRAND_LINE.x}
            y={BRAND_LINE.y}
            width={BRAND_LINE.width}
            height={BRAND_LINE.height}
            rx={BRAND_LINE.height / 2}
            fill={`url(#${gradientId})`}
          />
          <path d={BRAND_TAGLINE} fill={ink} />
        </>
      ) : null}
    </svg>
  )
}
