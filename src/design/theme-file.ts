/**
 * Το περιεχόμενο του theme.css, μορφοποιημένο με το Prettier του project,
 * ώστε το παραγόμενο αρχείο να περνά το "pnpm format:check" όπως είναι.
 * Το χρησιμοποιούν το scripts/build-tokens.ts και το test συγχρονισμού.
 */
import path from 'node:path'

import { format, resolveConfig } from 'prettier'

import { tokensToTheme } from './tokens'

export const THEME_FILE = path.resolve('src/app/(frontend)/theme.css')

export async function formattedTheme(): Promise<string> {
  const options = (await resolveConfig(THEME_FILE)) ?? {}
  return format(tokensToTheme(), { ...options, filepath: THEME_FILE })
}
