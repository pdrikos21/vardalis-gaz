/**
 * Οδηγός σχεδίασης (/styleguide): όλα τα δομικά στοιχεία του site σε μία
 * σελίδα, για έλεγχο σε desktop και κινητό πριν μπουν στις πραγματικές
 * σελίδες.
 *
 * - Κρυφή: noindex/nofollow (δεν εμφανίζεται σε μηχανές αναζήτησης) και
 *   κανένας σύνδεσμος του site δεν οδηγεί εδώ.
 * - Στατική: δεν ρωτά τη βάση, φτιάχνεται μία φορά στο build.
 * - Τα χρώματα και οι αντιθέσεις διαβάζονται ζωντανά από τα tokens: ό,τι
 *   αλλάζει στο tokens.ts φαίνεται εδώ αυτόματα.
 */
import type { Metadata } from 'next'
import React from 'react'

import {
  Button,
  ButtonLink,
  Card,
  Dimension,
  Field,
  Icon,
  iconNames,
  Section,
  type ButtonVariant,
} from '@/components/ui'
import { BrandLogo } from '@/components/site/BrandLogo'
import { contrastRatio } from '@/design/contrast'
import { colors, contrastPairs, radius, shadow } from '@/design/tokens'

export const metadata: Metadata = {
  // Η κατάληξη " | Vardalis Gaz" μπαίνει από το layout.
  title: 'Οδηγός σχεδίασης',
  robots: { index: false, follow: false },
}

/** Πού χρησιμοποιείται κάθε χρώμα (ίδιο με τον πίνακα του docs/ARCHITECTURE.md). */
const colorUse: Record<keyof typeof colors, string> = {
  pipe: 'Κύριο μπλε: links, κύρια κουμπιά, focus',
  'pipe-deep': 'Hover του κύριου κουμπιού',
  'pipe-soft': 'Φόντο δευτερεύοντος κουμπιού, επιλογές',
  meter: 'Πράσινο λογοτύπου: ενέργεια, εξοικονόμηση, εικονίδια',
  'meter-deep': 'Το πράσινο όταν είναι κείμενο ή hover',
  night: 'Κείμενο και σκούρες ενότητες',
  paper: 'Φόντο σελίδας',
  white: 'Κάρτες και πεδία',
  gasline: 'Μόνο βλάβες 24/7 και ασφάλεια',
  steel: 'Δευτερεύον κείμενο',
  'steel-night': 'Δευτερεύον κείμενο σε σκούρο',
  rule: 'Λεπτά διαχωριστικά',
  'rule-strong': 'Περιγράμματα πεδίων',
  error: 'Σφάλματα φορμών',
}

/** Τα χρώματα που είναι αρκετά σκούρα για λευκή γραφή πάνω τους. */
const darkSwatches = new Set(['pipe', 'pipe-deep', 'meter-deep', 'night', 'steel', 'error'])

/** Το σύστημα κουμπιών (κύμα 9.14): μία χρήση ανά παραλλαγή. */
const buttonVariants: { variant: ButtonVariant; label: string; use: string }[] = [
  { variant: 'primary', label: 'Ζητήστε προσφορά', use: 'Primary: η κύρια ενέργεια' },
  { variant: 'secondary', label: 'Δείτε τις υπηρεσίες', use: 'Secondary' },
  { variant: 'outline', label: 'Περισσότερες πληροφορίες', use: 'Outline' },
  { variant: 'ghost', label: 'Όλα τα έργα', use: 'Ghost: δευτερεύουσες ενέργειες' },
  { variant: 'contact', label: '210 000 0000', use: 'Contact: τηλέφωνο, email' },
]

const typeScale = [
  { tag: 'h1', note: 'h1, 38 έως 64px' },
  { tag: 'h2', note: 'h2 (ενότητες), 36 έως 48px' },
  { tag: 'h3', note: 'h3 (κάρτες), 22 έως 26px' },
  { tag: 'h4', note: 'h4, 22 έως 26px' },
] as const

export default function StyleguidePage() {
  return (
    <>
      {/* Κεφαλίδα της σελίδας */}
      <Section
        headingLevel="h1"
        title="Οδηγός σχεδίασης"
        intro="Τα δομικά στοιχεία του νέου site σε ένα σημείο. Εσωτερική σελίδα, δεν εμφανίζεται στις μηχανές αναζήτησης."
      >
        <Dimension label="Vardalis Gaz, design system" className="max-w-xl" />
      </Section>

      {/* 0. Λογότυπο (κύμα 9.14) */}
      <Section
        tone="white"
        title="Λογότυπο"
        intro="Το V με τη φλόγα, το όνομα, η πράσινη γραμμή και το Energy solutions. Στο header η οριζόντια εκδοχή, σε σκούρο φόντο η λευκή. Τα αρχεία είναι στο /brand."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="grid place-items-center rounded-card border border-rule bg-white p-10">
            <BrandLogo variant="primary" className="h-24 w-auto max-w-full" />
          </div>
          <div className="on-night grid place-items-center rounded-card p-10">
            <BrandLogo variant="primary" tone="white" className="h-24 w-auto max-w-full" />
          </div>
          <div className="grid place-items-center rounded-card border border-rule bg-paper p-8">
            <BrandLogo className="h-12 w-auto max-w-full" />
          </div>
          <div className="flex items-center justify-center gap-8 rounded-card border border-rule bg-white p-8">
            <BrandLogo variant="symbol" className="size-20" />
            <BrandLogo variant="symbol" className="size-10" />
            <BrandLogo variant="symbol" className="size-6" />
          </div>
        </div>
      </Section>

      {/* 1. Χρώματα */}
      <Section
        tone="white"
        title="Χρώματα"
        intro="Μόνο αυτά τα χρώματα υπάρχουν στο site. Το μπλε και το πράσινο έρχονται από το λογότυπο."
      >
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(Object.keys(colors) as (keyof typeof colors)[]).map((name) => (
            <li key={name} className="overflow-hidden rounded-card border border-rule">
              <div
                className="flex h-24 items-end p-3 text-sm font-semibold"
                style={{
                  backgroundColor: colors[name],
                  color: darkSwatches.has(name) ? colors.white : colors.night,
                }}
              >
                {colors[name]}
              </div>
              <div className="p-3">
                <p className="font-semibold">{name}</p>
                <p className="text-sm text-steel">{colorUse[name]}</p>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-16 text-xl">Αντιθέσεις κειμένου (WCAG AA)</h3>
        <p className="mt-2 max-w-(--container-measure) text-steel">
          Κάθε ζεύγος ελέγχεται και από τα αυτόματα tests. Όριο 4.5:1 για κείμενο, 3:1 για
          περιγράμματα και focus.
        </p>
        {/* Στο κινητό ο πίνακας κυλά πλάγια: tabIndex για να κυλά και με τα
            βέλη του πληκτρολογίου, και όνομα για τον αναγνώστη οθόνης. */}
        <div
          className="mt-6 overflow-x-auto"
          role="region"
          aria-label="Πίνακας αντιθέσεων κειμένου"
          tabIndex={0}
        >
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule-strong">
                <th scope="col" className="py-2 pr-4">
                  Δείγμα
                </th>
                <th scope="col" className="py-2 pr-4">
                  Χρήση
                </th>
                <th scope="col" className="py-2 pr-4 text-right">
                  Αντίθεση
                </th>
                <th scope="col" className="py-2 text-right">
                  Όριο
                </th>
              </tr>
            </thead>
            <tbody>
              {contrastPairs.map(({ use, fg, bg, min }) => (
                <tr key={use} className="border-b border-rule">
                  <td className="py-2 pr-4">
                    {min >= 4.5 ? (
                      // Ζεύγος κειμένου: δείγμα γραμμάτων.
                      <span
                        className="inline-block rounded-control px-2.5 py-1 font-semibold"
                        style={{ color: colors[fg], backgroundColor: colors[bg] }}
                      >
                        Αα 123
                      </span>
                    ) : (
                      // Ζεύγος περιγράμματος (όριο 3:1): δείγμα πλαισίου, όχι κείμενο.
                      <span
                        aria-hidden
                        className="inline-block h-8 w-20 rounded-control align-middle"
                        style={{
                          backgroundColor: colors[bg],
                          boxShadow: `inset 0 0 0 2px ${colors[fg]}`,
                        }}
                      />
                    )}
                  </td>
                  <td className="py-2 pr-4">
                    {use}
                    <span className="block text-steel">
                      {fg} σε {bg}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-right font-semibold tabular-nums">
                    {contrastRatio(colors[fg], colors[bg]).toFixed(2)}:1
                  </td>
                  <td className="py-2 text-right tabular-nums">{min}:1</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* 2. Τυπογραφία */}
      <Section
        title="Τυπογραφία"
        intro="Commissioner, ελληνική μεταβλητή γραμματοσειρά. Οι τίτλοι έχουν πεπλατυσμένες απολήξεις, το κείμενο όχι."
      >
        <div className="grid gap-8">
          <div className="grid gap-2 border-b border-rule pb-8">
            <p className="text-sm text-steel">Τίτλος hero, 56 έως 80px, βάρος 750</p>
            <p
              aria-hidden="true"
              className="max-w-[20ch] text-(length:--text-display) leading-(--text-display--line-height) font-[750] tracking-[-0.035em] text-balance [font-variation-settings:var(--font-heading-axes)]"
            >
              Ενέργεια. Θέρμανση. Τεχνογνωσία.
            </p>
          </div>
          {typeScale.map(({ tag: Tag, note }) => (
            <div key={Tag} className="grid gap-2 border-b border-rule pb-8">
              <p className="text-sm text-steel">{note}</p>
              {/* aria-hidden: δείγματα, όχι πραγματικοί τίτλοι της σελίδας. */}
              <Tag aria-hidden="true">Εγκατάσταση φυσικού αερίου</Tag>
            </div>
          ))}
          <div className="grid max-w-(--container-measure) gap-4">
            <p className="text-sm text-steel">Κείμενο μεγάλο (20px) και κανονικό (17px)</p>
            <p className="text-lg">
              Αναλαμβάνουμε τη μελέτη, την αδειοδότηση και την εγκατάσταση, από την αίτηση στον
              διαχειριστή του δικτύου μέχρι την πρώτη ανάφλεξη του λέβητα.
            </p>
            <p>
              Η ετήσια συντήρηση κρατά τον λέβητα ασφαλή και οικονομικό. Ελέγχουμε την καύση, τον
              καπναγωγό και τη στεγανότητα του δικτύου, και σας δίνουμε το φύλλο ελέγχου που ζητά ο
              νόμος. <a href="#">Δείτε πώς γίνεται η συντήρηση</a>.
            </p>
            <p className="text-sm text-steel">
              Μικρό κείμενο (14px): σημειώσεις, ημερομηνίες, στοιχεία έργων.
            </p>
          </div>
        </div>
      </Section>

      {/* 3. Κουμπιά */}
      <Section
        id="buttons"
        tone="white"
        title="Κουμπιά"
        intro="Ένα σύστημα παντού: μπλε η κύρια ενέργεια, μία ανά ενότητα. Το πράσινο μένει για ενέργεια και εξοικονόμηση, το κίτρινο μόνο για τη γραμμή βλαβών."
      >
        <div className="grid gap-8">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {buttonVariants.map(({ variant, label, use }) => (
              <li key={variant} className="grid justify-items-start gap-2">
                <p className="text-sm text-steel">{use}</p>
                <Button variant={variant} icon={variant === 'contact' ? 'phone' : undefined}>
                  {label}
                </Button>
              </li>
            ))}
            <li className="grid justify-items-start gap-2">
              <p className="text-sm text-steel">Μη διαθέσιμο</p>
              <Button variant="primary" disabled>
                Ζητήστε προσφορά
              </Button>
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="tel:+302100000000" variant="emergency" size="lg" icon="phone">
              Βλάβη; Καλέστε 24/7
            </ButtonLink>
            <ButtonLink href="/styleguide#cards" variant="primary" size="lg" iconAfter="arrow">
              Όλες οι υπηρεσίες
            </ButtonLink>
          </div>
        </div>
      </Section>

      {/* 3β. Σκούρα ενότητα */}
      <Section
        tone="night"
        title="Σκούρα ενότητα"
        intro="Για το footer και για ενότητες που θέλουμε να ξεχωρίζουν. Εδώ το focus ring γίνεται κίτρινο."
      >
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink href="tel:+302100000000" variant="emergency" icon="phone">
            Γραμμή βλαβών 24/7
          </ButtonLink>
          <Button variant="primary">Ζητήστε προσφορά</Button>
          <Button variant="inverse">Επικοινωνία</Button>
        </div>
        <p className="mt-8 max-w-(--container-measure)">
          Ένας σύνδεσμος σε σκούρο φόντο: <a href="#">ωράριο και περιοχές εξυπηρέτησης</a>.
        </p>
        <Dimension label="24 ώρες, 7 ημέρες" className="mt-10 max-w-xl" />
      </Section>

      {/* 4. Εικονίδια */}
      <Section
        title="Εικονίδια"
        intro="Δική μας σχεδίαση σε ύφος μηχανικού σχεδίου: πλέγμα 24px, τετράγωνες απολήξεις. Παίρνουν το χρώμα του κειμένου."
      >
        <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-card border border-rule bg-rule sm:grid-cols-6">
          {iconNames.map((name) => (
            <li key={name} className="flex flex-col items-center gap-3 bg-white px-2 py-6">
              <Icon name={name} size={32} className="text-pipe" />
              <span className="text-sm text-steel">{name}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* 5. Κάρτες */}
      <Section
        id="cards"
        tone="white"
        title="Κάρτες"
        intro="Όλη η κάρτα πατιέται, αλλά ο σύνδεσμος είναι μόνο ο τίτλος."
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Card title="Φυσικό αέριο" icon="flame" href="/styleguide#cards">
            Μελέτη, αδειοδότηση και σύνδεση με το δίκτυο, με ένα συμβόλαιο.
          </Card>
          <Card title="Συντήρηση λέβητα" icon="boiler" href="/styleguide#cards">
            Ετήσιος έλεγχος καύσης και φύλλο ελέγχου, όπως ορίζει ο νόμος.
          </Card>
          <Card title="Υδραυλικές εργασίες" icon="faucet" href="/styleguide#cards">
            Δίκτυα ύδρευσης και αποχέτευσης, ανακαινίσεις μπάνιου και κουζίνας.
          </Card>
          <Card
            title="Πολυκατοικία στο Περιστέρι"
            meta="Κεντρική θέρμανση, 2026"
            href="/styleguide#cards"
            media={<MediaPlaceholder />}
          />
          <Card
            title="Μονοκατοικία στη Νίκαια"
            meta="Αυτόνομη θέρμανση, 2025"
            href="/styleguide#cards"
            media={<MediaPlaceholder />}
          />
          <Card title="Κάρτα χωρίς σύνδεσμο" icon="shield">
            Για πληροφορίες που δεν οδηγούν πουθενά, π.χ. πιστοποιήσεις.
          </Card>
        </div>
      </Section>

      {/* 6. Φόρμες */}
      <Section
        title="Φόρμες"
        intro="Ετικέτα πάνω από το πεδίο, βοήθεια όπου χρειάζεται, σφάλμα που λέει πώς διορθώνεται."
      >
        <form className="grid max-w-xl gap-6" action="#" noValidate>
          <Field label="Ονοματεπώνυμο" name="name" required autoComplete="name" />
          <Field
            label="Τηλέφωνο"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            defaultValue="21012"
            error="Το τηλέφωνο έχει 10 ψηφία, π.χ. 210 123 4567."
          />
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            hint="Για να σας στείλουμε γραπτή προσφορά."
          />
          <Field label="Μήνυμα" name="message" type="multiline" required rows={4} />
          <div>
            <Button variant="primary" type="submit">
              Αποστολή
            </Button>
          </div>
        </form>
      </Section>

      {/* 7. Γωνίες, σκιές, διάσταση */}
      <Section
        tone="white"
        title="Γωνίες, σκιές, διάσταση"
        intro="Μικρές γωνίες με ιεραρχία. Σκιές μόνο για ό,τι αιωρείται πάνω από τη σελίδα."
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Sample label={`control, ${radius.control}`}>
            <div className="h-20 rounded-control border border-rule-strong bg-paper" />
          </Sample>
          <Sample label={`card, ${radius.card}`}>
            <div className="h-20 rounded-card border border-rule-strong bg-paper" />
          </Sample>
          <Sample label="float: header, μενού">
            <div className="h-20 rounded-card bg-white shadow-float" title={shadow.float} />
          </Sample>
          <Sample label="overlay: διάλογοι">
            <div className="h-20 rounded-card bg-white shadow-overlay" title={shadow.overlay} />
          </Sample>
        </div>
        <div className="mt-12 grid max-w-xl gap-6">
          <Dimension label="Από το 1998" />
          <Dimension />
        </div>
      </Section>
    </>
  )
}

/** Θέση εικόνας έργου: πλέγμα "χαρτιού σχεδίου" μέχρι να μπουν φωτογραφίες. */
function MediaPlaceholder() {
  return (
    <div
      aria-hidden
      className="flex h-full items-center justify-center text-steel"
      style={{
        backgroundImage: `linear-gradient(${colors.rule} 1px, transparent 1px), linear-gradient(90deg, ${colors.rule} 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      }}
    >
      <Icon name="pipe" size={40} />
    </div>
  )
}

function Sample({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3">
      {children}
      <p className="text-sm text-steel">{label}</p>
    </div>
  )
}
