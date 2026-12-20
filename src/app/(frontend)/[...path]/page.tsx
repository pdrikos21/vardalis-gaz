/**
 * Κάθε διεύθυνση που δεν αντιστοιχεί σε σελίδα του site (π.χ. URL του παλιού
 * site, όπως "/ypiresies.html" ή "/index.php?page=erga"):
 *  - αν υπάρχει ανακατεύθυνση στο CMS, ο επισκέπτης πηγαίνει στη νέα σελίδα,
 *  - αλλιώς βλέπει τη σελίδα 404 (not-found.tsx), με σωστό κωδικό 404.
 *
 * Οι σελίδες του site (και το /admin, /api) έχουν προτεραιότητα: εδώ
 * φτάνουν ΜΟΝΟ όσες διευθύνσεις δεν βρήκαν σελίδα.
 */
import { redirectOrNotFound } from '@/lib/get-content'

type Props = {
  params: Promise<{ path: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function CatchAll({ params, searchParams }: Props) {
  const { path } = await params
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) query.append(key, item)
    }
  }
  return redirectOrNotFound(`/${path.join('/')}`, query.toString())
}
