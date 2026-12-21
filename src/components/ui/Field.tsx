/**
 * Πεδίο φόρμας με ετικέτα, βοήθεια και μήνυμα σφάλματος.
 *
 * Προσβασιμότητα (WCAG):
 *  - Η ετικέτα συνδέεται με το πεδίο (htmlFor/id): το πάτημα στην ετικέτα
 *    εστιάζει το πεδίο και ο αναγνώστης οθόνης διαβάζει το όνομά του.
 *  - Η βοήθεια και το σφάλμα συνδέονται με aria-describedby: διαβάζονται
 *    μαζί με το πεδίο. Με σφάλμα, το πεδίο δηλώνει aria-invalid.
 *  - Το σφάλμα δεν δείχνεται ΜΟΝΟ με κόκκινο χρώμα: έχει εικονίδιο και κείμενο.
 *  - Σημειώνουμε τα ΠΡΟΑΙΡΕΤΙΚΑ πεδία, όχι τα υποχρεωτικά: οι περισσότεροι
 *    άνθρωποι καταλαβαίνουν πιο εύκολα το "(προαιρετικό)" από ένα αστεράκι.
 *
 * Κείμενο 17px: πάνω από 16px, ώστε το iPhone να μη μεγεθύνει τη σελίδα
 * όταν πατάς στο πεδίο.
 */
import React, { useId } from 'react'

import { cn } from '@/lib/cn'

import { Icon } from './Icon'

type FieldProps = {
  label: string
  name: string
  /** Είδος πεδίου. multiline = πολλές γραμμές (μήνυμα), select = λίστα επιλογών. */
  type?: 'text' | 'email' | 'tel' | 'multiline' | 'select'
  required?: boolean
  /** Βοηθητικό κείμενο κάτω από την ετικέτα (π.χ. "Θα σας καλέσουμε εμείς"). */
  hint?: string
  /** Μήνυμα σφάλματος: τι πήγε στραβά και πώς διορθώνεται. */
  error?: string
  /** Συμπλήρωση από τον browser (name, tel, email, street-address, ...). */
  autoComplete?: string
  defaultValue?: string
  placeholder?: string
  /** Γραμμές για multiline. */
  rows?: number
  /** Μέγιστο μήκος (ο browser δεν αφήνει να γραφτούν περισσότερα). */
  maxLength?: number
  /** Οι επιλογές του select. Το placeholder γίνεται η πρώτη, κενή επιλογή. */
  options?: Array<{ label: string; value: string }>
  className?: string
}

/** Το κατάλληλο πληκτρολόγιο στο κινητό για κάθε είδος πεδίου. */
const inputModes: Record<string, React.HTMLAttributes<HTMLInputElement>['inputMode']> = {
  email: 'email',
  tel: 'tel',
}

export function Field({
  label,
  name,
  type = 'text',
  required = false,
  hint,
  error,
  autoComplete,
  defaultValue,
  placeholder,
  rows = 5,
  maxLength,
  options = [],
  className,
}: FieldProps) {
  const id = `field-${useId().replace(/:/g, '')}`
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  const control = cn(
    'block w-full rounded-control border bg-white px-3.5 py-3 text-base text-night',
    'placeholder:text-steel',
    // Χωρίς σφάλμα: γκρι περίγραμμα (3.4:1). Με σφάλμα: κόκκινο, πιο παχύ.
    error ? 'border-error shadow-[inset_0_0_0_1px_var(--color-error)]' : 'border-rule-strong',
  )

  const shared = {
    id,
    name,
    required,
    defaultValue,
    autoComplete,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: control,
  }

  return (
    <div className={cn('grid gap-1.5', className)}>
      <label htmlFor={id} className="font-semibold">
        {label}
        {required ? null : <span className="font-normal text-steel"> (προαιρετικό)</span>}
      </label>

      {hint ? (
        <p id={hintId} className="text-sm text-steel">
          {hint}
        </p>
      ) : null}

      {type === 'multiline' ? (
        <textarea rows={rows} maxLength={maxLength} placeholder={placeholder} {...shared} />
      ) : type === 'select' ? (
        <select {...shared}>
          <option value="">{placeholder ?? 'Επιλέξτε...'}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          inputMode={inputModes[type]}
          maxLength={maxLength}
          placeholder={placeholder}
          {...shared}
        />
      )}

      {error ? (
        <p id={errorId} className="flex items-start gap-2 text-sm font-semibold text-error">
          <Icon name="alert" size={18} className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
