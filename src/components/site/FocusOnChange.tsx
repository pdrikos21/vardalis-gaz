'use client'

/**
 * Μεταφέρει την εστίαση σε ένα στοιχείο (π.χ. τον τίτλο της νέας ερώτησης
 * του οδηγού) κάθε φορά που αλλάζει το "κλειδί" του. ΟΧΙ στο πρώτο άνοιγμα
 * της σελίδας: εκεί ο επισκέπτης ξεκινά από την αρχή, όπως παντού.
 *
 * Χωρίς αυτό, μετά από ένα πάτημα ο αναγνώστης οθόνης θα έμενε στο κουμπί
 * που μόλις εξαφανίστηκε, και στο κινητό η νέα ερώτηση μπορεί να ήταν εκτός
 * οθόνης. Η εστίαση φέρνει το στοιχείο και στην οθόνη.
 */
import { useEffect, useRef } from 'react'

export function FocusOnChange({ targetId, changeKey }: { targetId: string; changeKey: string }) {
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const target = document.getElementById(targetId)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  }, [targetId, changeKey])

  return null
}
