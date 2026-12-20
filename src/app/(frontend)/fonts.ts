/**
 * Γραμματοσειρές: Commissioner, από το πακέτο @fontsource-variable.
 *
 * Τα αρχεία σερβίρονται από τον ΔΙΚΟ μας server (next/font/local): καμία
 * κλήση στη Google ούτε στο build ούτε στον επισκέπτη (ταχύτητα και GDPR).
 *
 * Δύο αρχεία, ένα για λατινικά (και αριθμούς) και ένα για ελληνικά. Δηλώνονται
 * ως δύο οικογένειες στη σειρά: ο browser παίρνει κάθε χαρακτήρα από την πρώτη
 * που τον έχει. Τα αρχεία "full" περιέχουν και τους άξονες FLAR/VOLM των τίτλων.
 * Το adjustFontFallback ρυθμίζει τη γραμματοσειρά αναμονής στις ίδιες
 * διαστάσεις, ώστε το κείμενο να μη "πηδάει" όταν φορτώσει η κανονική (CLS).
 */
import localFont from 'next/font/local'

export const commissionerGreek = localFont({
  src: '../../../node_modules/@fontsource-variable/commissioner/files/commissioner-greek-full-normal.woff2',
  variable: '--font-commissioner-greek',
  weight: '100 900',
  display: 'swap',
  preload: true,
  adjustFontFallback: 'Arial',
})

export const commissionerLatin = localFont({
  src: '../../../node_modules/@fontsource-variable/commissioner/files/commissioner-latin-full-normal.woff2',
  variable: '--font-commissioner-latin',
  weight: '100 900',
  display: 'swap',
  preload: true,
  adjustFontFallback: 'Arial',
})
