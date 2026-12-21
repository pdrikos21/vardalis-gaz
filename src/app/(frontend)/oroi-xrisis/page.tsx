/**
 * Σελίδα "Όροι χρήσης" (/oroi-xrisis). Το κείμενο αλλάζει από το CMS:
 * Ρυθμίσεις > Νομικά κείμενα (βλ. components/site/LegalPage.tsx).
 */
import type { Metadata } from 'next'

import { LegalPage, legalMetadata } from '@/components/site/LegalPage'

export async function generateMetadata(): Promise<Metadata> {
  return legalMetadata('terms')
}

export default function TermsPage() {
  return <LegalPage kind="terms" />
}
