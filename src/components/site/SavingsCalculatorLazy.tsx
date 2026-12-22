'use client'

/**
 * Ο υπολογιστής εξοικονόμησης για τα blocks του Page Builder: ο κώδικάς του
 * κατεβαίνει ΜΟΝΟ σε σελίδες που έχουν το block. Χωρίς αυτό, θα έμπαινε
 * στον κοινό κώδικα όλων των blocks και θα τον κατέβαζε κάθε σελίδα του
 * Page Builder (π.χ. η αρχική), ακόμα κι αν δεν τον δείχνει.
 *
 * Ο server αποδίδει κανονικά το HTML (ssr): ο επισκέπτης βλέπει αμέσως τον
 * υπολογισμό, και ο browser "ζωντανεύει" τον υπολογιστή όταν κατέβει ο κώδικας.
 */
import dynamic from 'next/dynamic'

export const SavingsCalculatorLazy = dynamic(() =>
  import('./SavingsCalculator').then((module) => module.SavingsCalculator),
)
