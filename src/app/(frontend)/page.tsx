/**
 * Προσωρινή αρχική σελίδα ("υπό κατασκευή").
 *
 * Είναι εντελώς στατική: δεν ρωτά τη βάση, οπότε το Next.js τη φτιάχνει
 * μία φορά στο build (static generation) και σερβίρεται ακαριαία.
 * Η πραγματική αρχική με το Page Builder έρχεται στα Κύματα 4 και 5.
 */
export default function HomePage() {
  return (
    <section className="placeholder" aria-labelledby="placeholder-title">
      <p className="placeholder__brand">Vardalis Gaz</p>
      <h1 id="placeholder-title" className="placeholder__title">
        Ο νέος μας ιστότοπος είναι υπό κατασκευή
      </h1>
      <p className="placeholder__text">
        Εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών. Σύντομα κοντά σας.
      </p>
    </section>
  )
}
