'use client'

/**
 * Η "Διαδρομή του αερίου" για τα blocks του Page Builder: ο κώδικάς της
 * κατεβαίνει ΜΟΝΟ σε σελίδες που έχουν το block (όπως ο υπολογιστής
 * εξοικονόμησης). Ο server αποδίδει κανονικά τα κείμενα των σταθμών και το
 * στατικό σχέδιο, ενώ η 3D σκηνή κατεβαίνει χωριστά, όταν πλησιάσει.
 */
import dynamic from 'next/dynamic'

export const GasJourneyLazy = dynamic(() =>
  import('./GasJourney').then((module) => module.GasJourney),
)
