/**
 * Η θερμική κάμερα σε στατικό σχέδιο (πρόσοψη σπιτιού), για όσους έχουν
 * ζητήσει μειωμένη κίνηση ή δεν έχουν WebGL, και ως "αφίσα" πριν φορτώσει
 * η 3D σκηνή. Ίδια παλέτα και ίδιες "θερμοκρασίες" με τη 3D σκηνή
 * (lib/thermal.ts). Διακοσμητικό: το περιεχόμενο είναι στη λεζάντα.
 */
import React, { useId } from 'react'

import { thermalHex, type ThermalReading } from '@/lib/thermal'

export function ThermalDiagram({ reading, testId }: { reading: ThermalReading; testId?: string }) {
  const id = useId().replace(/:/g, '')
  const { wall, roof, glass, flue, plume, uneven } = reading
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
      aria-hidden
      focusable="false"
      data-testid={testId}
    >
      <defs>
        {/* Άνιση ζέστη: πιο ζεστό το δωμάτιο με τον λέβητα (αριστερά). */}
        <linearGradient id={`${id}-wall`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={thermalHex(wall + uneven * 0.8)} />
          <stop offset="1" stopColor={thermalHex(wall - uneven * 0.4)} />
        </linearGradient>
        <radialGradient id={`${id}-plume`}>
          <stop offset="0" stopColor={thermalHex(0.35 + plume * 0.6)} stopOpacity={plume} />
          <stop offset="1" stopColor={thermalHex(0.2)} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="400" height="300" fill={thermalHex(0.03)} />
      <rect y="250" width="400" height="50" fill={thermalHex(0.07)} />

      {/* Καυσαέρια πάνω από την καμινάδα. */}
      {[
        [130, 40, 16],
        [124, 22, 22],
        [134, 2, 28],
      ].map(([cx, cy, r]) => (
        <circle key={cy} cx={cx} cy={cy} r={r} fill={`url(#${id}-plume)`} />
      ))}
      <rect x="120" y="52" width="20" height="44" fill={thermalHex(flue)} />

      {/* Στέγη, τοίχοι, πλάκα ορόφου. */}
      <path d="M80 110 L200 50 L320 110 Z" fill={thermalHex(roof)} />
      <rect x="90" y="110" width="220" height="140" fill={`url(#${id}-wall)`} />
      <rect x="86" y="177" width="228" height="6" fill={thermalHex(wall + 0.06)} />

      {/* Τζάμια και πόρτα. */}
      <g fill={thermalHex(glass)}>
        <rect x="110" y="130" width="36" height="30" />
        <rect x="182" y="130" width="36" height="30" />
        <rect x="254" y="130" width="36" height="30" />
        <rect x="110" y="200" width="36" height="30" fill={thermalHex(glass + uneven * 0.6)} />
        <rect x="254" y="200" width="36" height="30" />
      </g>
      <rect x="182" y="192" width="36" height="58" fill={thermalHex(wall + 0.08)} />
    </svg>
  )
}
