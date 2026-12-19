/**
 * Unit tests για τις διαδρομές του site και τους κανόνες των redirects.
 */
import { describe, expect, it } from 'vitest'

import { normalizeRedirectPath, validateRedirectFrom } from '@/lib/redirects'
import { absoluteUrl, isRoutedCollection, pathFor } from '@/lib/routes'

describe('Διαδρομές', () => {
  it('φτιάχνει τη διαδρομή κάθε εγγράφου', () => {
    expect(pathFor('services', 'lebites')).toBe('/ypiresies/lebites')
    expect(pathFor('projects', 'nikaia')).toBe('/erga/nikaia')
    expect(pathFor('service-categories', 'thermansi')).toBe('/katigories/thermansi')
  })

  it('πλήρες URL χωρίς διπλά "/"', () => {
    expect(absoluteUrl('https://www.vardalisgaz.gr/', '/erga/nikaia')).toBe(
      'https://www.vardalisgaz.gr/erga/nikaia',
    )
  })

  it('ξέρει ποιες συλλογές έχουν σελίδες', () => {
    expect(isRoutedCollection('services')).toBe(true)
    expect(isRoutedCollection('users')).toBe(false)
  })
})

describe('Κανονικοποίηση redirects', () => {
  it.each([
    ['/palia-selida/', '/palia-selida'],
    ['palia-selida', '/palia-selida'],
    ['  /palia  ', '/palia'],
    ['https://www.palio-site.gr/ypiresies.html', '/ypiresies.html'],
    ['https://www.palio-site.gr/index.php?page=erga', '/index.php?page=erga'],
    ['/index.php?page=a/b/', '/index.php?page=a/b/'],
    ['/', '/'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeRedirectPath(input)).toBe(expected)
  })

  it('απορρίπτει διαδρομές του συστήματος και κενές', () => {
    expect(validateRedirectFrom('/admin')).toMatch(/ανήκουν στο σύστημα/)
    expect(validateRedirectFrom('/api/users')).toMatch(/ανήκουν στο σύστημα/)
    expect(validateRedirectFrom('/')).toMatch(/παλιά διαδρομή/)
    expect(validateRedirectFrom('/me kena')).toMatch(/κενά/)
    expect(validateRedirectFrom('/administration-palio')).toBe(true)
  })
})
