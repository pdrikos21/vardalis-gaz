/**
 * Η "Διαδρομή του αερίου" σε στατικό σχέδιο (τομή σπιτιού, σαν μηχανολογικό
 * σχέδιο). Φαίνεται:
 *  - πριν κατέβει η 3D σκηνή (ως "αφίσα": κανένα κενό, καμία μετατόπιση),
 *  - ΑΝΤΙ για την 3D σκηνή, σε όσους έχουν ζητήσει μειωμένη κίνηση ή σε
 *    συσκευές χωρίς WebGL.
 *
 * Οι αριθμοί 1 έως 5 είναι οι σταθμοί της διαδρομής. Ο τρέχων σταθμός
 * φωτίζεται. Το σχέδιο είναι διακοσμητικό για τους αναγνώστες οθόνης:
 * το περιεχόμενο είναι στα κείμενα των σταθμών.
 */
import React from 'react'

import { cn } from '@/lib/cn'

/** Πού είναι ο αριθμός κάθε σταθμού στο σχέδιο (με τη σειρά των σταθμών). */
const MARKERS: Array<[number, number]> = [
  [712, 452],
  [690, 292],
  [452, 222],
  [236, 300],
  [598, 196],
]

const LINE = 'var(--color-steel-night)'
const GAS = 'var(--color-gasline)'
const HEAT = '#f08c3a'

export function GasJourneyDiagram({ active, className }: { active: number; className?: string }) {
  const heated = active >= 4
  return (
    <svg
      viewBox="0 0 800 500"
      className={cn('block h-full w-full', className)}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      focusable="false"
      data-testid="gas-journey-diagram"
    >
      {/* Έδαφος και δρόμος. */}
      <line x1="40" y1="380" x2="780" y2="380" stroke={LINE} strokeWidth="1.5" />
      <line
        x1="640"
        y1="392"
        x2="780"
        y2="392"
        stroke={LINE}
        strokeOpacity="0.4"
        strokeDasharray="10 8"
      />
      <text x="700" y="372" fill={LINE} fontSize="13" textAnchor="middle">
        δρόμος
      </text>

      {/* Το σπίτι: ισόγειο, όροφος, στέγη. */}
      <g fill="none" stroke={LINE} strokeWidth="1.5" strokeOpacity="0.8">
        <rect
          x="230"
          y="140"
          width="380"
          height="240"
          fill={heated ? 'rgb(240 140 58 / 0.08)' : 'none'}
        />
        <line x1="230" y1="260" x2="610" y2="260" />
        <path d="M218 140 L420 58 L622 140" />
        <line x1="420" y1="260" x2="420" y2="380" strokeOpacity="0.4" />
        <line x1="420" y1="140" x2="420" y2="260" strokeOpacity="0.4" />
        <rect x="270" y="170" width="60" height="45" strokeOpacity="0.5" />
        <rect x="510" y="170" width="60" height="45" strokeOpacity="0.5" />
      </g>

      {/* Ο αγωγός του δικτύου (τομή) και η παροχή ως τον μετρητή. */}
      <circle cx="712" cy="414" r="9" fill="none" stroke={GAS} strokeWidth="2.5" />
      <path d="M703 414 H640 V345" fill="none" stroke={GAS} strokeWidth="3" />
      <rect x="626" y="300" width="28" height="44" fill="var(--color-night)" stroke={LINE} />
      <rect x="632" y="308" width="16" height="9" fill="var(--color-meter)" />

      {/* Η εσωτερική σωλήνωση ως τον λέβητα. */}
      <path d="M626 322 H600 V250 H282 V286" fill="none" stroke={GAS} strokeWidth="3" />
      <rect x="262" y="286" width="40" height="52" fill="#e6ecf2" stroke={LINE} />
      <rect x="273" y="316" width="18" height="10" fill="#08121f" />
      {active >= 3 ? <path d="M282 324 l-4 -6 l4 -5 l4 5 z" fill="#4fb3ff" /> : null}

      {/* Θέρμανση: σωλήνες και καλοριφέρ. */}
      <g fill="none" stroke={HEAT} strokeOpacity={heated ? 1 : 0.35} strokeWidth="2.5">
        <path d="M282 338 V368 H560 V350" />
        <path d="M282 368 H248 V250 V246 H560 V236" />
      </g>
      <g
        fill={heated ? HEAT : 'none'}
        fillOpacity="0.85"
        stroke={HEAT}
        strokeOpacity={heated ? 1 : 0.5}
      >
        <rect x="520" y="326" width="60" height="26" />
        <rect x="300" y="210" width="50" height="26" />
        <rect x="520" y="210" width="60" height="26" />
      </g>

      {/* Οι αριθμοί των σταθμών. */}
      {MARKERS.map(([x, y], index) => (
        <g key={index}>
          <circle
            cx={x}
            cy={y}
            r="15"
            fill={index === active ? 'var(--color-gasline)' : 'var(--color-night)'}
            stroke={index === active ? 'var(--color-gasline)' : LINE}
            strokeWidth="1.5"
          />
          <text
            x={x}
            y={y + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="650"
            fill={index === active ? 'var(--color-night)' : 'var(--color-white)'}
          >
            {index + 1}
          </text>
        </g>
      ))}
    </svg>
  )
}
