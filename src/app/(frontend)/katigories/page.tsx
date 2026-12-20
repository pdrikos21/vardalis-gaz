/**
 * /katigories: δεν έχει δική της σελίδα. Όλες οι κατηγορίες φαίνονται στη
 * σελίδα "Υπηρεσίες", οπότε ο επισκέπτης πηγαίνει εκεί (μόνιμη ανακατεύθυνση).
 */
import { permanentRedirect } from 'next/navigation'

import { SERVICES_CRUMB } from '@/lib/catalog'

export default function CategoriesIndex(): never {
  permanentRedirect(SERVICES_CRUMB.href)
}
