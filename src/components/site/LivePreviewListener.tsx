'use client'
/**
 * Ακούει το admin (Live Preview): κάθε φορά που σώζεται το έγγραφο
 * (και με το αυτόματο σώσιμο, κάθε 2 δευτερόλεπτα), ξαναφορτώνει τα
 * δεδομένα της σελίδας από τον server, χωρίς να ξαναφορτώσει όλη τη
 * σελίδα. Υπάρχει ΜΟΝΟ σε προεπισκόπηση (δεν φτάνει ποτέ σε επισκέπτες).
 */
import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import React, { useCallback, useState } from 'react'

export function LivePreviewListener() {
  const router = useRouter()
  const refresh = useCallback(() => router.refresh(), [router])
  // Το admin και το site είναι στην ίδια διεύθυνση: δεχόμαστε μηνύματα μόνο από αυτήν.
  const [origin] = useState(() => (typeof window === 'undefined' ? '' : window.location.origin))
  return origin ? <RefreshRouteOnSave refresh={refresh} serverURL={origin} /> : null
}
