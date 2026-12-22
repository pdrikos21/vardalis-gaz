/**
 * Hook της συλλογής Χρήστες: κάθε νέος κωδικός (νέος χρήστης ή αλλαγή
 * κωδικού) πρέπει να περνά τους κανόνες του lib/password-policy.ts.
 * Αλλιώς η αποθήκευση σταματά, με το μήνυμα κάτω από το πεδίο του κωδικού.
 */
import { type CollectionBeforeValidateHook, ValidationError } from 'payload'

import { checkPassword } from '../lib/password-policy'

export const enforcePasswordPolicy: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  const password = data?.password
  // Χωρίς νέο κωδικό (π.χ. αλλαγή ονόματος): τίποτα να ελέγξουμε.
  if (typeof password !== 'string' || password === '') return data
  const email = (data?.email as string | undefined) ?? (originalDoc?.email as string | undefined)
  const result = checkPassword(password, email)
  if (result !== true) {
    throw new ValidationError({
      collection: 'users',
      errors: [{ path: 'password', message: result }],
      req,
    })
  }
  return data
}
