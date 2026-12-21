/**
 * E2E: "Πολιτική απορρήτου" και "Όροι χρήσης" (κύμα 6.3, desktop και κινητό).
 *  - Σύνδεσμοι στο footer κάθε σελίδας και στη φόρμα επικοινωνίας.
 *  - Το έτοιμο κείμενο, με τους πραγματικούς χρόνους διατήρησης.
 *  - Ό,τι γράψει η εταιρεία στο CMS φαίνεται αμέσως στη σελίδα.
 */
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import { lexical } from '../../src/lib/legal.js'
import config from '../../src/payload.config.js'
import type { Legal } from '../../src/payload-types.js'

type LegalContent = NonNullable<Legal['privacy']>['content']

/** Τα νομικά κείμενα πίσω στο έτοιμο κείμενο. */
async function resetLegal() {
  const payload = await getPayload({ config })
  await payload.updateGlobal({
    slug: 'legal',
    data: {
      privacy: { content: null, updatedOn: null },
      terms: { content: null, updatedOn: null },
    },
  })
}

test.describe('Νομικά κείμενα', () => {
  test.beforeAll(resetLegal)
  test.afterAll(resetLegal)

  test('Πολιτική απορρήτου από το footer, με το έτοιμο κείμενο', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Πολιτική απορρήτου' }).click()
    await expect(page).toHaveURL(/\/politiki-aporritou$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Πολιτική απορρήτου' })).toBeVisible()
    await expect(page.getByText('Τελευταία ενημέρωση: 21/12/2026')).toBeVisible()
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { name: 'Για πόσο τα κρατάμε' })).toBeVisible()
    await expect(main).toContainText('σβήνονται αυτόματα 24 μήνες μετά την αποστολή τους')
    await expect(main).toContainText('μετά από 30 ημέρες')
    // Καμία θέση δεν μένει ασυμπλήρωτη.
    await expect(main).not.toContainText('{')
  })

  test('Όροι χρήσης από το footer, με σύνδεσμο στην Πολιτική απορρήτου', async ({ page }) => {
    await page.goto('/erga')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Όροι χρήσης' }).click()
    await expect(page).toHaveURL(/\/oroi-xrisis$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Όροι χρήσης' })).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'Πολιτική απορρήτου' }).click()
    await expect(page).toHaveURL(/\/politiki-aporritou$/)
  })

  test('η φόρμα επικοινωνίας παραπέμπει στην Πολιτική απορρήτου', async ({ page }) => {
    await page.goto('/epikoinonia')
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Πολιτική απορρήτου' }),
    ).toHaveAttribute('href', '/politiki-aporritou')
  })

  test('ό,τι γράψει η εταιρεία στο CMS φαίνεται αμέσως', async ({ page }) => {
    const payload = await getPayload({ config })
    await payload.updateGlobal({
      slug: 'legal',
      data: {
        terms: {
          content: lexical.doc(
            lexical.h2('Δοκιμαστικοί όροι E2E'),
            lexical.p('Ισχύουν για το site της {επωνυμία}.'),
          ) as LegalContent,
          updatedOn: '2027-01-15T10:00:00.000Z',
        },
      },
    })
    await page.goto('/oroi-xrisis')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { name: 'Δοκιμαστικοί όροι E2E' })).toBeVisible()
    await expect(main).not.toContainText('{επωνυμία}')
    await expect(page.getByText('Τελευταία ενημέρωση: 15/01/2027')).toBeVisible()
  })
})
