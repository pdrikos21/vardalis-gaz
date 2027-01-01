/**
 * Το hero ως τεχνικό σχέδιο (κύμα 9.14): η ΙΔΙΑ εγκατάσταση με τη 3D σκηνή
 * (ίδια δεδομένα, layout.ts), σε πρόσοψη, σαν φύλλο μηχανολογικού σχεδίου:
 * πλέγμα, γραμμές, σύμβολα (βάνες, κυκλοφορητής, μανόμετρα), διαστάσεις σε
 * mm, ονόματα γραμμών και υπόμνημα.
 *
 * Καθαρό SVG από τον server: ελαφρύ, ευκρινές σε κάθε οθόνη, χωρίς
 * JavaScript. Οι γραμμές "σχεδιάζονται" μία φορά στο άνοιγμα (CSS, όχι με
 * μειωμένη κίνηση). Δύο εκδοχές: φαρδιά (desktop) και 4:3 (κινητό).
 */
import React from 'react'

import { cn } from '@/lib/cn'

import { type HotspotItem, Hotspots } from './Hotspots'
import {
  BEND_RADIUS,
  BOILER,
  CLIPS,
  FLUE,
  GAUGES,
  HOTSPOT_ANCHORS,
  HOTSPOT_PARTS,
  type HotspotPart,
  PIPES,
  type Point3,
  PUMP,
  SMALL_SCREEN_HIDDEN,
  VALVES,
  VESSEL,
} from './layout'

/** Ένα "φύλλο": μέγεθος του viewBox και πού πέφτει το 0 του σχεδίου. */
interface Sheet {
  width: number
  height: number
  /** Pixel ανά μέτρο. */
  scale: number
  /** Το x (m) στην αριστερή άκρη και το y (m) στην πάνω άκρη. */
  left: number
  top: number
}

/** Φαρδύ φύλλο (desktop): η εγκατάσταση στα δεξιά, όπως η 3D σκηνή. */
export const WIDE_SHEET: Sheet = { width: 2400, height: 1000, scale: 470, left: -3.1, top: 2.18 }
/** Φύλλο 4:3 (κινητό, κουτί): η εγκατάσταση στη μέση. */
export const BOX_SHEET: Sheet = { width: 1200, height: 900, scale: 440, left: -1.25, top: 2.16 }

const px = (sheet: Sheet, x: number) => (x - sheet.left) * sheet.scale
const py = (sheet: Sheet, y: number) => (sheet.top - y) * sheet.scale

/** Η θέση ενός σημείου στο φύλλο (0..1): για τα hotspots. */
export function sheetPosition(sheet: Sheet, point: Point3): { x: number; y: number } {
  return { x: px(sheet, point[0]) / sheet.width, y: py(sheet, point[1]) / sheet.height }
}

/** Διαδρομή SVG ενός σωλήνα, με στρογγυλεμένες γωνίες (όπως στη 3D σκηνή). */
function pipePath(sheet: Sheet, points: readonly Point3[]): string {
  const flat = points.map(([x, y]) => [px(sheet, x), py(sheet, y)] as const)
  // Κρατά μόνο τα σημεία που αλλάζουν θέση στην πρόσοψη.
  const unique = flat.filter(
    (point, index) =>
      index === 0 || point[0] !== flat[index - 1]![0] || point[1] !== flat[index - 1]![1],
  )
  const radius = BEND_RADIUS * sheet.scale
  let d = `M${unique[0]![0].toFixed(1)} ${unique[0]![1].toFixed(1)}`
  for (let index = 1; index < unique.length; index += 1) {
    const corner = unique[index]!
    const next = unique[index + 1]
    if (!next) {
      d += ` L${corner[0].toFixed(1)} ${corner[1].toFixed(1)}`
      break
    }
    const previous = unique[index - 1]!
    const inLength = Math.hypot(corner[0] - previous[0], corner[1] - previous[1])
    const outLength = Math.hypot(next[0] - corner[0], next[1] - corner[1])
    const r = Math.min(radius, inLength / 2, outLength / 2)
    const enter = [
      corner[0] - ((corner[0] - previous[0]) / inLength) * r,
      corner[1] - ((corner[1] - previous[1]) / inLength) * r,
    ]
    const leave = [
      corner[0] + ((next[0] - corner[0]) / outLength) * r,
      corner[1] + ((next[1] - corner[1]) / outLength) * r,
    ]
    d += ` L${enter[0]!.toFixed(1)} ${enter[1]!.toFixed(1)} Q${corner[0].toFixed(1)} ${corner[1].toFixed(1)} ${leave[0]!.toFixed(1)} ${leave[1]!.toFixed(1)}`
  }
  return d
}

/** Χρώμα κάθε γραμμής στο σχέδιο (σκούρο φόντο, ανοιχτό φόντο). */
const LINE_COLOURS = {
  flow: ['#ff8a5c', '#c2410c'],
  hot: ['#ffb070', '#b45309'],
  gas: ['#f2c230', '#8a6a00'],
  return: ['#6ea8ff', '#1d4ed8'],
  vessel: ['#6ea8ff', '#1d4ed8'],
} as const

/** Τα ονόματα των γραμμών, κάτω από τους σωλήνες. */
const LINE_LABELS: Partial<Record<keyof typeof LINE_COLOURS, string>> = {
  flow: 'Προσαγωγή',
  hot: 'Ζεστό νερό',
  gas: 'Αέριο',
  return: 'Επιστροφή',
}

function Drawing({
  sheet,
  night,
  className,
}: {
  sheet: Sheet
  night: boolean
  className?: string
}) {
  const ink = night ? '#cfe0f5' : '#103d77'
  const soft = night ? '#a9b7c9' : '#526174'
  const paper = night ? '#0b1d36' : '#f4f7fa'
  const grid = night ? 'rgba(198,222,250,0.07)' : 'rgba(18,71,131,0.07)'
  const gridMajor = night ? 'rgba(198,222,250,0.16)' : 'rgba(18,71,131,0.15)'
  const s = sheet.scale
  const [bx, by] = BOILER.centre
  const [bw, bh] = BOILER.size
  const left = px(sheet, bx - bw / 2)
  const right = px(sheet, bx + bw / 2)
  const top = py(sheet, by + bh / 2)
  const bottom = py(sheet, BOILER.bottom)
  const minor = 0.05 * s
  const major = 0.5 * s
  // Το πλέγμα "κουμπώνει" στο 0 του σχεδίου (όπως ο τοίχος της 3D σκηνής).
  const gridX = ((px(sheet, 0) % major) + major) % major
  const gridY = ((py(sheet, 0) % major) + major) % major
  const id = `bp-${sheet.width}-${night ? 'n' : 'l'}`
  const stroke = { stroke: ink, fill: 'none', strokeWidth: 2.2, pathLength: 1 }
  let order = 0
  /** Κάθε γραμμή "σχεδιάζεται" λίγο μετά την προηγούμενη. */
  const draw = () => ({ style: { animationDelay: `${Math.min(1.4, order++ * 0.05)}s` } })

  return (
    <svg
      viewBox={`0 0 ${sheet.width} ${sheet.height}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn('blueprint-draw absolute inset-0 size-full', className)}
      aria-hidden="true"
    >
      <defs>
        <pattern id={`${id}-minor`} width={minor} height={minor} patternUnits="userSpaceOnUse">
          <path d={`M${minor} 0H0V${minor}`} fill="none" stroke={grid} strokeWidth="1" />
        </pattern>
        <pattern
          id={`${id}-major`}
          width={major}
          height={major}
          patternUnits="userSpaceOnUse"
          x={gridX}
          y={gridY}
        >
          <rect width={major} height={major} fill={`url(#${id}-minor)`} />
          <path d={`M${major} 0H0V${major}`} fill="none" stroke={gridMajor} strokeWidth="1.5" />
        </pattern>
        <radialGradient id={`${id}-fade`} cx={px(sheet, 0.1) / sheet.width} cy="0.45" r="0.75">
          <stop offset="0" stopColor={paper} stopOpacity="0" />
          <stop offset="1" stopColor={night ? '#050d1b' : '#dfe6ee'} stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <rect width={sheet.width} height={sheet.height} fill={paper} />
      <rect width={sheet.width} height={sheet.height} fill={`url(#${id}-major)`} />
      <rect width={sheet.width} height={sheet.height} fill={`url(#${id}-fade)`} />

      {/* Καμινάδα και λέβητας. */}
      <path
        {...stroke}
        {...draw()}
        d={`M${px(sheet, -FLUE.radius)} ${top} V${py(sheet, FLUE.from[1] + FLUE.rise + 0.13)} M${px(sheet, FLUE.radius)} ${top} V${py(sheet, FLUE.from[1] + FLUE.rise + 0.13)}`}
      />
      <rect
        {...stroke}
        {...draw()}
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        rx={0.026 * s}
      />
      <rect
        {...stroke}
        {...draw()}
        strokeWidth={1.4}
        x={left + 0.008 * s}
        y={py(sheet, by + bh / 2 - 0.02)}
        width={right - left - 0.016 * s}
        height={(bh * 0.74 - 0.02) * s}
        rx={0.006 * s}
      />
      <rect
        {...stroke}
        {...draw()}
        strokeWidth={1.4}
        x={left + 0.015 * s}
        y={py(sheet, BOILER.bottom + 0.128)}
        width={right - left - 0.03 * s}
        height={0.105 * s}
        rx={0.006 * s}
      />
      <rect
        {...stroke}
        {...draw()}
        strokeWidth={1.4}
        x={px(sheet, bx - 0.099)}
        y={py(sheet, BOILER.bottom + 0.098)}
        width={0.118 * s}
        height={0.046 * s}
        rx={2}
      />

      {/* Σωλήνες, με το χρώμα της γραμμής τους. */}
      {PIPES.map((run) => (
        <path
          key={run.kind}
          d={pipePath(sheet, run.points)}
          fill="none"
          stroke={LINE_COLOURS[run.kind][night ? 0 : 1]}
          strokeWidth={Math.max(3, run.diameter * s * 0.55)}
          strokeLinecap="round"
          pathLength={1}
          {...draw()}
        />
      ))}

      {/* Βάνες: το σύμβολο "παπιγιόν" και η λαβή. */}
      {VALVES.map(({ at: [x, y] }) => {
        const cx = px(sheet, x)
        const cy = py(sheet, y)
        const w = 0.018 * s
        const h = 0.03 * s
        return (
          <g key={`${x}-${y}`}>
            <path
              {...stroke}
              {...draw()}
              d={`M${cx - w} ${cy - h} L${cx + w} ${cy - h} L${cx - w} ${cy + h} L${cx + w} ${cy + h} Z`}
            />
            <path {...stroke} {...draw()} d={`M${cx} ${cy} H${cx + 0.055 * s}`} />
          </g>
        )
      })}

      {/* Κυκλοφορητής: κύκλος με τρίγωνο (η φορά της ροής). */}
      <g>
        <circle
          {...stroke}
          {...draw()}
          cx={px(sheet, PUMP.centre[0])}
          cy={py(sheet, PUMP.centre[1])}
          r={0.05 * s}
        />
        <path
          {...stroke}
          {...draw()}
          d={`M${px(sheet, PUMP.centre[0] - 0.035)} ${py(sheet, PUMP.centre[1] + 0.025)} L${px(sheet, PUMP.centre[0] + 0.035)} ${py(sheet, PUMP.centre[1] + 0.025)} L${px(sheet, PUMP.centre[0])} ${py(sheet, PUMP.centre[1] - 0.04)} Z`}
        />
      </g>

      {/* Μανόμετρα. */}
      {GAUGES.map(({ at: [x, y] }) => (
        <g key={`${x}-${y}`}>
          <circle {...stroke} {...draw()} cx={px(sheet, x)} cy={py(sheet, y)} r={0.034 * s} />
          <path
            {...stroke}
            {...draw()}
            d={`M${px(sheet, x)} ${py(sheet, y)} L${px(sheet, x + 0.02)} ${py(sheet, y + 0.014)}`}
          />
        </g>
      ))}

      {/* Δοχείο διαστολής (κάψουλα). */}
      <rect
        {...stroke}
        {...draw()}
        x={px(sheet, VESSEL.centre[0] - VESSEL.radius)}
        y={py(sheet, VESSEL.centre[1] + VESSEL.height / 2)}
        width={VESSEL.radius * 2 * s}
        height={VESSEL.height * s}
        rx={VESSEL.radius * 0.9 * s}
      />

      {/* Στηρίγματα. */}
      {CLIPS.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          {...stroke}
          {...draw()}
          strokeWidth={1.4}
          x={px(sheet, x - 0.02)}
          y={py(sheet, y + 0.006)}
          width={0.04 * s}
          height={0.012 * s}
        />
      ))}

      {/* Διαστάσεις του λέβητα (mm): πλάτος από πάνω, ύψος αριστερά. */}
      <g stroke={soft} strokeWidth={1.2} fill="none">
        <path
          d={`M${left} ${top - 0.06 * s} H${right} M${left} ${top - 0.085 * s} V${top - 0.035 * s} M${right} ${top - 0.085 * s} V${top - 0.035 * s}`}
        />
        <path
          d={`M${left - 0.06 * s} ${top} V${bottom} M${left - 0.085 * s} ${top} H${left - 0.035 * s} M${left - 0.085 * s} ${bottom} H${left - 0.035 * s}`}
        />
      </g>
      <g fill={soft} fontSize={0.028 * s} fontFamily="inherit" textAnchor="middle">
        <text x={(left + right) / 2} y={top - 0.075 * s}>
          {Math.round(bw * 1000)}
        </text>
        <text
          x={left - 0.075 * s}
          y={(top + bottom) / 2}
          transform={`rotate(-90 ${left - 0.075 * s} ${(top + bottom) / 2})`}
        >
          {Math.round(bh * 1000)}
        </text>
      </g>

      {/* Ονόματα γραμμών, κάθετα, στο κάτω μέρος κάθε σωλήνα. */}
      <g fontSize={0.026 * s} fontFamily="inherit">
        {PIPES.map((run) => {
          const label = LINE_LABELS[run.kind]
          if (!label) return null
          const last = run.points[run.points.length - 1]!
          const x = px(sheet, last[0]) + 0.02 * s
          const y = py(sheet, 0.3)
          return (
            <text
              key={run.kind}
              x={x}
              y={y}
              fill={LINE_COLOURS[run.kind][night ? 0 : 1]}
              transform={`rotate(-90 ${x} ${y})`}
            >
              {label}
            </text>
          )
        })}
      </g>

      {/* Υπόμνημα (title block) κάτω δεξιά, όπως σε κάθε φύλλο σχεδίου. */}
      <g transform={`translate(${sheet.width - 0.86 * s} ${sheet.height - 0.3 * s})`}>
        <rect width={0.78 * s} height={0.22 * s} fill="none" stroke={soft} strokeWidth={1.2} />
        <path
          d={`M0 ${0.11 * s} H${0.78 * s} M${0.5 * s} ${0.11 * s} V${0.22 * s}`}
          stroke={soft}
          strokeWidth={1}
        />
        <g fill={soft} fontSize={0.03 * s} fontFamily="inherit">
          <text x={0.025 * s} y={0.07 * s} fill={ink}>
            Εγκατάσταση επιτοίχιου λέβητα
          </text>
          <text x={0.025 * s} y={0.18 * s}>
            Vardalis Gaz
          </text>
          <text x={0.525 * s} y={0.18 * s}>
            Πρόσοψη, mm
          </text>
        </g>
      </g>
    </svg>
  )
}

export function HeroBlueprint({
  night,
  hotspots,
  stage,
}: {
  night: boolean
  hotspots: HotspotItem[]
  /** Φαρδιά "σκηνή" σε desktop (αλλιώς πάντα κουτί 4:3). */
  stage: boolean
}) {
  const box = Object.fromEntries(
    HOTSPOT_PARTS.map((part) => [part, sheetPosition(BOX_SHEET, HOTSPOT_ANCHORS[part])]),
  ) as Record<HotspotPart, { x: number; y: number }>
  const wide = Object.fromEntries(
    HOTSPOT_PARTS.map((part) => [part, sheetPosition(WIDE_SHEET, HOTSPOT_ANCHORS[part])]),
  ) as Record<HotspotPart, { x: number; y: number }>
  return (
    <div
      data-hero-blueprint=""
      className={cn(
        'relative aspect-[4/3] overflow-hidden rounded-card',
        stage && 'lg:absolute lg:inset-0 lg:aspect-auto lg:rounded-none',
      )}
    >
      <div
        role="img"
        aria-label="Τεχνικό σχέδιο: επιτοίχιος λέβητας με κυκλοφορητή, βάνες, μανόμετρα και δοχείο διαστολής, σε πρόσοψη με διαστάσεις."
        className="absolute inset-0"
      >
        <Drawing sheet={BOX_SHEET} night={night} className={stage ? 'lg:hidden' : undefined} />
        {stage ? <Drawing sheet={WIDE_SHEET} night={night} className="max-lg:hidden" /> : null}
      </div>
      {hotspots.length > 0 ? (
        <Hotspots
          items={hotspots}
          positions={box}
          widePositions={stage ? wide : undefined}
          night={night}
          trackAs="hero"
          hideOnSmall={SMALL_SCREEN_HIDDEN}
        />
      ) : null}
    </div>
  )
}
