/**
 * E2E: security headers στον πραγματικό browser (κύμα 7.2, desktop).
 *  - Κάθε σελίδα έχει Content-Security-Policy με ΝΕΟ nonce κάθε φορά, και
 *    τα inline scripts του Next.js το φέρουν.
 *  - Καμία παραβίαση του CSP στις σελίδες του site: τίποτα δικό μας δεν
 *    μπλοκάρεται.
 *  - Ένα "φυτεμένο" script (XSS) και ένα ξένο iframe ΜΠΛΟΚΑΡΟΝΤΑΙ.
 *  - Το admin έχει τη δική του, πιο χαλαρή πολιτική.
 */
import { expect, NO_A11Y, type Page, test } from './fixtures'

/** Το nonce από το CSP μιας απάντησης. */
function nonceOf(csp: string | undefined): string | undefined {
  return csp?.match(/'nonce-([^']+)'/)?.[1]
}

/** Καταγράφει κάθε παραβίαση του CSP στη σελίδα (από την πρώτη στιγμή). */
async function watchViolations(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const store: string[] = []
    ;(window as unknown as { __csp: string[] }).__csp = store
    document.addEventListener('securitypolicyviolation', (event) => {
      store.push(`${event.effectiveDirective} ${event.blockedURI}`)
    })
  })
  return () => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)
}

test.describe('Security headers', () => {
  test('CSP με νέο nonce σε κάθε σελίδα, και τα υπόλοιπα headers', async ({ request }) => {
    const first = await request.get('/')
    const second = await request.get('/')
    const csp = first.headers()['content-security-policy']
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/)
    expect(csp).toContain("frame-ancestors 'self'")
    expect(nonceOf(csp)).toBeTruthy()
    expect(nonceOf(csp)).not.toBe(nonceOf(second.headers()['content-security-policy']))

    expect(first.headers()).toMatchObject({
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'cross-origin-opener-policy': 'same-origin',
    })
    expect(first.headers()['permissions-policy']).toContain('camera=()')
    expect(first.headers()['x-powered-by']).toBeUndefined()
  })

  test('τα scripts της σελίδας έχουν το nonce, και καμία παραβίαση', async ({ page }) => {
    const violations = await watchViolations(page)
    for (const path of [
      '/',
      '/ypiresies',
      '/erga',
      '/epikoinonia',
      '/ti-xreiazomai?odigos=thermansi.syntirisi',
      '/politiki-aporritou',
      '/den-yparxei-e2e',
    ]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      // Τα inline scripts του Next.js ΠΡΕΠΕΙ να έχουν το nonce. Όσα φορτώνουν
      // εκείνα (κομμάτια JS) επιτρέπονται χωρίς nonce ('strict-dynamic').
      const scripts = await page.evaluate(() =>
        [...document.scripts]
          .filter((script) => script.type !== 'application/ld+json')
          .map((script) => ({
            inline: !script.src && Boolean(script.textContent?.trim()),
            nonce: Boolean(script.nonce),
          })),
      )
      expect(scripts.filter((script) => script.nonce).length, path).toBeGreaterThan(0)
      expect(
        scripts.filter((script) => script.inline && !script.nonce),
        path,
      ).toEqual([])
      expect(await violations(), path).toEqual([])
    }
  })

  // Η σελίδα μένει σκόπιμα "χαλασμένη" (ξένο iframe, εικόνα χωρίς alt).
  test(
    'ένα "φυτεμένο" script και ένα ξένο iframe μπλοκάρονται',
    { tag: NO_A11Y },
    async ({ page }) => {
      const violations = await watchViolations(page)
      await page.goto('/')
      await page.evaluate(() => {
        // XSS: κώδικας μέσα σε HTML (π.χ. από ένα πεδίο που δεν καθαρίστηκε).
        const box = document.createElement('div')
        box.innerHTML = '<img src="/den-yparxei.png" onerror="window.__xss = true">'
        document.body.append(box)
        // Iframe από site που δεν είναι στη λίστα.
        const frame = document.createElement('iframe')
        frame.src = 'https://example.com/'
        document.body.append(frame)
      })
      await expect.poll(async () => (await violations()).length).toBeGreaterThanOrEqual(2)
      const found = await violations()
      expect(found.some((entry) => entry.startsWith('script-src'))).toBe(true)
      expect(found.some((entry) => entry.startsWith('frame-src'))).toBe(true)
      expect(await page.evaluate(() => (window as unknown as { __xss?: boolean }).__xss)).toBe(
        undefined,
      )
    },
  )

  test('admin: δικό του CSP, μόνο για τα iframes', async ({ request }) => {
    const response = await request.get('/admin/login')
    expect(response.headers()['content-security-policy']).toBe(
      "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
    )
    expect(response.headers()['x-frame-options']).toBe('SAMEORIGIN')
  })
})
