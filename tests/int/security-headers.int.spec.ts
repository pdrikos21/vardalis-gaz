/**
 * Tests για τα security headers (κύμα 7.2):
 *  - το Content-Security-Policy επιτρέπει μόνο τα δικά μας scripts (nonce),
 *    και σε ανάπτυξη ό,τι χρειάζεται ο dev server,
 *  - ΚΑΘΕ iframe που φτιάχνει το site (video, χάρτης) επιτρέπεται: αν
 *    προστεθεί νέος πάροχος στο lib/embeds.ts, αυτό το test το "πιάνει",
 *  - το nonce είναι τυχαίο σε κάθε σελίδα,
 *  - HSTS μόνο στον production server.
 */
import { describe, expect, it } from 'vitest'

import { mapEmbedUrl, videoEmbedUrl } from '@/lib/embeds'
import {
  ADMIN_CSP,
  buildCsp,
  createNonce,
  FRAME_ORIGINS,
  securityHeaders,
} from '@/lib/security-headers'

/** Ένα directive του CSP, π.χ. τα "script-src ...". */
function directive(csp: string, name: string): string[] {
  const found = csp.split('; ').find((part) => part.startsWith(`${name} `) || part === name)
  return found ? found.split(' ').slice(1) : []
}

describe('Content-Security-Policy', () => {
  it('μόνο scripts με το nonce της σελίδας', () => {
    const csp = buildCsp({ nonce: 'abc123' })
    expect(directive(csp, 'script-src')).toEqual(["'self'", "'nonce-abc123'", "'strict-dynamic'"])
    expect(directive(csp, 'object-src')).toEqual(["'none'"])
    expect(directive(csp, 'base-uri')).toEqual(["'self'"])
    expect(directive(csp, 'form-action')).toEqual(["'self'"])
    expect(directive(csp, 'frame-ancestors')).toEqual(["'self'"])
    expect(directive(csp, 'connect-src')).toEqual(["'self'"])
    // Ό,τι μπλοκαριστεί, αναφέρεται στη συλλογή "Σφάλματα".
    expect(directive(csp, 'report-uri')).toEqual(['/api/error-logs/csp'])
    // Ποτέ unsafe-inline/unsafe-eval για scripts σε production.
    expect(csp).not.toMatch(/script-src[^;]*unsafe/)
    expect(csp).not.toContain('upgrade-insecure-requests')
  })

  it('σε ανάπτυξη: eval και websocket για τον dev server', () => {
    const csp = buildCsp({ nonce: 'x', dev: true })
    expect(directive(csp, 'script-src')).toContain("'unsafe-eval'")
    expect(directive(csp, 'connect-src')).toContain('ws:')
  })

  it('σε HTTPS: κάθε http:// αίτημα γίνεται https://', () => {
    expect(buildCsp({ nonce: 'x', upgradeInsecure: true })).toContain('upgrade-insecure-requests')
  })

  it('κάθε iframe του site (video, χάρτης) επιτρέπεται, και μόνο αυτά', () => {
    const frames = directive(buildCsp({ nonce: 'x' }), 'frame-src')
    const embeds = [
      videoEmbedUrl({ provider: 'youtube', id: 'dQw4w9WgXcQ' }),
      videoEmbedUrl({ provider: 'vimeo', id: '76979871' }),
      mapEmbedUrl(37.96, 23.65),
    ]
    for (const url of embeds) expect(frames).toContain(new URL(url).origin)
    expect(frames).toEqual([...FRAME_ORIGINS])
  })

  it('το nonce είναι τυχαίο σε κάθε σελίδα', () => {
    const nonces = new Set(Array.from({ length: 50 }, createNonce))
    expect(nonces.size).toBe(50)
    for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/)
  })

  it('admin: μόνο προστασία από iframes άλλων sites', () => {
    expect(directive(ADMIN_CSP, 'frame-ancestors')).toEqual(["'self'"])
    expect(directive(ADMIN_CSP, 'script-src')).toEqual([])
  })
})

describe('Τα υπόλοιπα headers', () => {
  const asMap = (production: boolean) =>
    Object.fromEntries(securityHeaders(production).map(({ key, value }) => [key, value]))

  it('σε κάθε απάντηση', () => {
    expect(asMap(false)).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Opener-Policy': 'same-origin',
    })
    expect(asMap(false)['Permissions-Policy']).toContain('camera=()')
  })

  it('HSTS μόνο στον production server', () => {
    expect(asMap(false)['Strict-Transport-Security']).toBeUndefined()
    expect(asMap(true)['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains')
  })
})
