/**
 * Το στατικό demo του site (κύμα 9.10): ένα αντίγραφο των δημόσιων σελίδων
 * στο GitHub Pages (https://pdrikos21.github.io/vardalis-gaz/), για το
 * portfolio του δημιουργού. Το φτιάχνει το "pnpm demo" (scripts/demo.mjs).
 *
 * Το NEXT_PUBLIC_DEMO=1 ορίζεται ΜΟΝΟ στο build του demo. Το Next.js το
 * "γράφει" μέσα στον κώδικα κατά το build, άρα ισχύει και στον browser. Στο
 * κανονικό site είναι πάντα false: τίποτα από αυτά δεν εμφανίζεται εκεί.
 *
 * Στο demo δεν υπάρχει server: οι φόρμες, οι μετρήσεις επισκεψιμότητας και
 * η αναφορά σφαλμάτων είναι απενεργοποιημένες, και μια μπάρα στην κορυφή
 * λέει στον επισκέπτη ότι βλέπει demo.
 */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === '1'

/** Ο κώδικας του site στο GitHub (link της μπάρας του demo). */
export const DEMO_SOURCE_URL = 'https://github.com/pdrikos21/vardalis-gaz'
