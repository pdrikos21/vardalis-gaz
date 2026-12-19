/**
 * Επικυρωμένες μεταβλητές περιβάλλοντος του server.
 *
 * Ο έλεγχος γίνεται ΜΙΑ φορά, τη στιγμή που φορτώνεται το module.
 * Ο υπόλοιπος κώδικας κάνει `import { env } from '@/lib/env'` και παίρνει
 * τιμές με σωστούς τύπους, αντί να διαβάζει απευθείας το process.env.
 *
 * ΜΟΝΟ για κώδικα που τρέχει στον server (Payload config, server components).
 */
import { parseEnv } from './schema'

export const env = parseEnv(process.env)

export type { Env } from './schema'
