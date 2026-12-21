/**
 * E2E: η προεπισκόπηση (desktop). Ο συνδεδεμένος συντάκτης βλέπει τις
 * πρόχειρες αλλαγές, με μπάρα "Προεπισκόπηση" και έξοδο. Οι επισκέπτες
 * ΔΕΝ βλέπουν ποτέ πρόχειρα, ούτε με τον σύνδεσμο της προεπισκόπησης.
 * Το Live Preview του admin δείχνει τη σωστή σελίδα.
 */
import { expect, type Page, test } from '@playwright/test'

import { login } from '../helpers/login'
import { resetPreview, seedPreview, testPreview } from '../helpers/preview'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

const path = `/${testPreview.slug}`
const previewLink = `/preview?path=${encodeURIComponent(path)}`

test.describe('Προεπισκόπηση', () => {
  let editor: Page
  let pageId: number

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    pageId = await seedPreview()
    editor = await (await browser.newContext()).newPage()
    await login({ page: editor, user: testUser })
  })

  test.afterAll(async () => {
    await resetPreview()
    await cleanupTestUser()
  })

  test('επισκέπτης: μόνο το δημοσιευμένο, και η προεπισκόπηση απαγορεύεται', async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: testPreview.published })).toBeVisible()
    await expect(page.getByText(testPreview.draft)).toHaveCount(0)

    const response = await page.request.get(previewLink, { maxRedirects: 0 })
    expect(response.status()).toBe(401)
    await page.goto(path)
    await expect(page.getByText('Προεπισκόπηση:')).toHaveCount(0)
  })

  test('συντάκτης: βλέπει το πρόχειρο, με μπάρα και έξοδο', async () => {
    await editor.goto(previewLink)
    await expect(editor).toHaveURL(new RegExp(`${path}$`))
    await expect(editor.getByRole('heading', { level: 1, name: testPreview.draft })).toBeVisible()
    await expect(editor.getByRole('status').filter({ hasText: 'Προεπισκόπηση:' })).toBeVisible()

    await editor.getByRole('link', { name: 'Έξοδος από την προεπισκόπηση' }).click()
    await expect(editor).toHaveURL(new RegExp(`${path}$`))
    await expect(
      editor.getByRole('heading', { level: 1, name: testPreview.published }),
    ).toBeVisible()
    await expect(editor.getByText('Προεπισκόπηση:')).toHaveCount(0)
  })

  test('ο σύνδεσμος προεπισκόπησης δεν στέλνει σε ξένο site', async () => {
    for (const bad of ['//kakoboulo.gr', 'https://kakoboulo.gr', '/\\kakoboulo.gr']) {
      const response = await editor.request.get(`/preview?path=${encodeURIComponent(bad)}`, {
        maxRedirects: 0,
      })
      expect(response.status(), bad).toBe(400)
    }
  })

  test('admin: το Live Preview δείχνει τη σελίδα και αλλάζει καθώς γράφει ο συντάκτης', async () => {
    await editor.goto(`/admin/collections/pages/${pageId}`)
    await editor.getByRole('button', { name: 'Live Preview' }).click()
    // Το admin συμπληρώνει τη σχετική διεύθυνση με τον server (http://...).
    const frame = editor.locator('#live-preview-iframe')
    await expect(frame).toHaveAttribute('src', /\/preview\?path=%2Fproepiskopisi-e2e$/)
    const preview = editor.frameLocator('#live-preview-iframe')
    await expect(preview.getByRole('heading', { level: 1, name: testPreview.draft })).toBeVisible()

    // Ο συντάκτης αλλάζει τον τίτλο: μετά το αυτόματο σώσιμο (2 δευτ.) η
    // προεπισκόπηση ανανεώνεται μόνη της, χωρίς Publish.
    await editor.fill('#field-title', testPreview.live)
    await expect(preview.getByRole('heading', { level: 1, name: testPreview.live })).toBeVisible({
      timeout: 20_000,
    })
  })
})
