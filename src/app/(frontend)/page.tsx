/**
 * Προσωρινή αρχική σελίδα ("υπό κατασκευή"), πλέον με τα design tokens.
 *
 * Είναι εντελώς στατική: δεν ρωτά τη βάση, οπότε το Next.js τη φτιάχνει
 * μία φορά στο build (static generation) και σερβίρεται ακαριαία.
 * Η πραγματική αρχική με το Page Builder έρχεται στα Κύματα 4 και 5.
 */
import type { Metadata } from 'next'

/** Η επίσημη διεύθυνση της αρχικής (canonical): χωρίς παραμέτρους (?utm=...). */
export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function HomePage() {
  return (
    <section
      aria-labelledby="placeholder-title"
      className="mx-auto flex min-h-svh max-w-(--container-page) flex-col justify-center px-5 py-16 sm:px-8"
    >
      <p className="mb-6 text-lg font-semibold text-pipe">Vardalis Gaz</p>
      <h1 id="placeholder-title" className="max-w-[16ch] text-night">
        Ο νέος μας ιστότοπος είναι υπό κατασκευή
      </h1>
      <p className="mt-6 max-w-(--container-measure) text-lg text-steel">
        Εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών. Σύντομα κοντά σας.
      </p>
    </section>
  )
}
