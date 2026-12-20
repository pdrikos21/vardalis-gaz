/**
 * Κουμπιά του site, σε δύο μορφές με ΙΔΙΑ εμφάνιση:
 *
 *  - <Button>: πραγματικό κουμπί (<button>), για ενέργειες (αποστολή φόρμας,
 *    άνοιγμα μενού).
 *  - <ButtonLink>: σύνδεσμος (<a>) που μοιάζει με κουμπί, για μετάβαση
 *    (σελίδα υπηρεσίας, κλήση με tel:, email με mailto:).
 *
 * Ο σωστός τύπος στοιχείου μετρά: ο αναγνώστης οθόνης λέει "κουμπί" ή
 * "σύνδεσμος", και το πληκτρολόγιο συμπεριφέρεται αντίστοιχα.
 *
 * Παραλλαγές (variant):
 *  - primary:   μπλε, η κύρια ενέργεια της σελίδας (μία ανά ενότητα)
 *  - accent:    πράσινο του λογοτύπου, με σκούρο κείμενο (π.χ. "Ζητήστε προσφορά")
 *  - secondary: περίγραμμα, για δευτερεύουσες ενέργειες
 *  - emergency: κίτρινο, ΜΟΝΟ για τη γραμμή βλαβών 24/7
 *  - inverse:   λευκό περίγραμμα, για σκούρες ενότητες (.on-night)
 *
 * Ελάχιστο ύψος 44px (md) και 52px (lg): άνετο για δάχτυλο στο κινητό.
 */
import Link from 'next/link'
import React from 'react'

import { cn } from '@/lib/cn'

import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'emergency' | 'inverse'
export type ButtonSize = 'md' | 'lg'

/** Κοινή βάση: διάταξη, τυπογραφία, γωνίες, μετάβαση χρώματος. */
const base =
  'inline-flex items-center justify-center gap-2.5 rounded-control font-semibold leading-tight ' +
  'no-underline transition-[background-color,color,box-shadow] duration-150 ease-precise ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

/**
 * Χρώματα ανά παραλλαγή. Όλα τα ζεύγη κειμένου/φόντου (και σε hover) είναι
 * στο contrastPairs του tokens.ts και ελέγχονται από τα tests.
 * Τα περιγράμματα είναι inset box-shadow (ring-inset): δεν αλλάζουν το μέγεθος
 * του κουμπιού, οπότε τίποτα δεν "πηδάει" στο hover.
 */
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-pipe text-white hover:bg-night',
  accent: 'bg-meter text-night hover:bg-meter-deep hover:text-white',
  secondary: 'bg-transparent text-pipe ring-1 ring-pipe ring-inset hover:bg-pipe hover:text-white',
  // Το κίτρινο δεν σκουραίνει (θα έβγαινε εκτός παλέτας): στο hover
  // αποκτά έντονο σκούρο περίγραμμα, σαν ταμπέλα προειδοποίησης.
  emergency: 'bg-gasline text-night hover:ring-2 hover:ring-night hover:ring-inset',
  inverse: 'bg-transparent text-white ring-1 ring-white ring-inset hover:bg-white hover:text-night',
}

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4.5 text-base',
  lg: 'min-h-13 px-6 text-lg',
}

/** Οι κλάσεις ενός κουμπιού (εξάγεται για χρήση και σε άλλα στοιχεία). */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
}: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cn(base, variants[variant], sizes[size])
}

type CommonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Εικονίδιο πριν από το κείμενο (π.χ. phone στο κουμπί κλήσης). */
  icon?: IconName
  /** Εικονίδιο μετά το κείμενο (π.χ. arrow σε "Δείτε όλες τις υπηρεσίες"). */
  iconAfter?: IconName
  className?: string
  children: React.ReactNode
}

/** Το περιεχόμενο: εικονίδιο, κείμενο, εικονίδιο. Ίδιο και στις δύο μορφές. */
function Content({ icon, iconAfter, size, children }: Omit<CommonProps, 'variant' | 'className'>) {
  const iconSize = size === 'lg' ? 22 : 20
  return (
    <>
      {icon ? <Icon name={icon} size={iconSize} className="shrink-0" /> : null}
      <span>{children}</span>
      {iconAfter ? <Icon name={iconAfter} size={iconSize} className="shrink-0" /> : null}
    </>
  )
}

type ButtonProps = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>

export function Button({
  variant,
  size,
  icon,
  iconAfter,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    // type="button" από προεπιλογή: ένα κουμπί μέσα σε φόρμα δεν την
    // υποβάλλει κατά λάθος. Για υποβολή δίνουμε ρητά type="submit".
    <button
      type={type}
      data-ui="button"
      className={cn(buttonClasses({ variant, size }), className)}
      {...rest}
    >
      <Content icon={icon} iconAfter={iconAfter} size={size}>
        {children}
      </Content>
    </button>
  )
}

type ButtonLinkProps = CommonProps & {
  href: string
  /** Για εξωτερικά sites: ανοίγει σε νέα καρτέλα με ασφαλή rel. */
  external?: boolean
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children' | 'href'>

/** Εσωτερικός σύνδεσμος = διαδρομή του site, π.χ. "/ypiresies/lebites". */
function isInternal(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//')
}

export function ButtonLink({
  href,
  external = false,
  variant,
  size,
  icon,
  iconAfter,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = cn(buttonClasses({ variant, size }), className)
  const content = (
    <Content icon={icon} iconAfter={iconAfter} size={size}>
      {children}
    </Content>
  )

  // Εσωτερικές σελίδες: <Link> του Next.js (πλοήγηση χωρίς πλήρη φόρτωση
  // και προφόρτωση της σελίδας όταν φανεί ο σύνδεσμος).
  if (isInternal(href) && !external) {
    return (
      <Link href={href} data-ui="button" className={classes} {...rest}>
        {content}
      </Link>
    )
  }

  // tel:, mailto: και εξωτερικά sites: απλό <a>.
  return (
    <a
      href={href}
      data-ui="button"
      className={classes}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {content}
    </a>
  )
}
