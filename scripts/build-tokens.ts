/**
 * Γράφει το src/app/(frontend)/theme.css από τα design tokens.
 * Χρήση: pnpm tokens (μετά από κάθε αλλαγή στο src/design/tokens.ts).
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import { formattedTheme, THEME_FILE } from '../src/design/theme-file'

writeFileSync(THEME_FILE, await formattedTheme())
console.log(`OK: ${path.relative(process.cwd(), THEME_FILE)}`)
