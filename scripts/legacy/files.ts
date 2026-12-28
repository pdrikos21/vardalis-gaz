/**
 * Πού βρίσκονται τα αρχεία του παλιού site στον υπολογιστή (κύμα 8.1).
 * Κοινό για το "legacy:fetch" (τα γράφει) και το "legacy:import" (τα διαβάζει).
 */
import path from 'node:path'

import { normalizeLegacyUrl } from '../../src/lib/legacy/clean'

/** Ο φάκελος της εισαγωγής: legacy-import/ στη ρίζα του project (εκτός git). */
export const LEGACY_DIR = path.resolve('legacy-import')

/**
 * Η τοπική διαδρομή ενός αρχείου του WordPress: ό,τι ακολουθεί το
 * "wp-content/uploads/", μέσα στο files/ (π.χ. files/2019/09/fvto-077.jpg).
 */
export function legacyFilePath(dir: string, url: string): string {
  const relative = normalizeLegacyUrl(url).split('/wp-content/uploads/')[1] ?? ''
  return path.join(dir, 'files', ...relative.split('/').map((part) => decodeURIComponent(part)))
}
