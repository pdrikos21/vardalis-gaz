/**
 * Tests για τη φόρμα επικοινωνίας (κύμα 5.1):
 *  - έλεγχος στοιχείων (parseInquiry) και προσυμπλήρωση από τη διεύθυνση,
 *  - προστασία από spam χωρίς CAPTCHA (εισιτήριο, παγίδα, όριο, links),
 *  - τα email (περιεχόμενο, ασφάλεια HTML) και οι ρυθμίσεις SMTP,
 *  - καταχώριση σε πραγματικό Payload (βάση δοκιμών), αποστολή email με
 *    "ψεύτικο" ταχυδρομείο, και δικαιώματα: ο επισκέπτης δεν διαβάζει ποτέ
 *    τα αιτήματα των άλλων.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { emailAdapter, isEmailConfigured } from '@/lib/email'
import { parseEnv } from '@/lib/env/schema'
import {
  inquiryHref,
  inquiryReference,
  kindFromParam,
  multiLine,
  newRequestId,
  parseInquiry,
  parseRequestId,
  singleLine,
} from '@/lib/inquiry'
import { companyEmail, customerEmail, escapeHtml, type InquiryEmailData } from '@/lib/inquiry-email'
import { RESERVED_PAGE_SLUGS } from '@/lib/routes'
import { STATIC_PATHS } from '@/lib/sitemap'
import {
  checkFormToken,
  clientIp,
  countLinks,
  createFormToken,
  hashIp,
  looksLikeSpam,
  MAX_FILL_MS,
  MIN_FILL_MS,
  RATE_LIMIT,
} from '@/lib/spam'
import {
  deliverInquiryEmails,
  EXPIRED_MESSAGE,
  LIMITED_MESSAGE,
  RETRY_MESSAGE,
  submitInquiry,
} from '@/lib/submit-inquiry'
import config from '@/payload.config'

import { resetInquiries, seedInquiries, testInquiry } from '../helpers/inquiries'

const SECRET = 'test-secret-που-δεν-είναι-το-πραγματικό-0123456789'

/** Έγκυρα στοιχεία φόρμας. */
const valid = {
  kind: 'quote',
  name: testInquiry.name,
  phone: testInquiry.phone,
  email: testInquiry.email,
  area: testInquiry.area,
  service: testInquiry.service.slug,
  message: testInquiry.message,
}

describe('Έλεγχος στοιχείων (parseInquiry)', () => {
  it('έγκυρα στοιχεία: καθαρισμένα και έτοιμα για αποθήκευση', () => {
    const result = parseInquiry({ ...valid, name: '  Γιώργος   Παπαδόπουλος E2E ' })
    expect(result).toEqual({
      ok: true,
      data: {
        kind: 'quote',
        name: 'Γιώργος Παπαδόπουλος E2E',
        phone: testInquiry.phone,
        email: testInquiry.email,
        area: testInquiry.area,
        serviceSlug: testInquiry.service.slug,
        message: testInquiry.message,
      },
    })
  })

  it('τα προαιρετικά πεδία (email, περιοχή, υπηρεσία) μπορούν να λείπουν', () => {
    const result = parseInquiry({ ...valid, email: '', area: '', service: '' })
    expect(result.ok && result.data).toMatchObject({ email: null, area: null, serviceSlug: null })
  })

  it('λάθη: ένα μήνυμα ανά πεδίο, και ό,τι γράφτηκε επιστρέφει πίσω', () => {
    const result = parseInquiry({ kind: 'kati-allo', name: 'Γ', phone: '123', email: 'xx@' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(Object.keys(result.errors).sort()).toEqual(['email', 'kind', 'message', 'name', 'phone'])
    expect(result.errors.phone).toMatch(/690 123 4567/)
    expect(result.values.name).toBe('Γ')
  })

  it('όρια μήκους για όνομα και μήνυμα', () => {
    const long = parseInquiry({ ...valid, name: 'Α'.repeat(81), message: 'Μ'.repeat(2001) })
    expect(long.ok).toBe(false)
    if (long.ok) return
    expect(long.errors.name).toMatch(/80/)
    expect(long.errors.message).toMatch(/2000/)
    const short = parseInquiry({ ...valid, message: 'Γεια' })
    expect(!short.ok && short.errors.message).toMatch(/περισσότερα/)
  })

  it('ασφάλεια: καμία αλλαγή γραμμής σε πεδία μίας γραμμής (header injection)', () => {
    const result = parseInquiry({ ...valid, name: 'Γιώργος\r\nBcc: spam@kako.test E2E' })
    expect(result.ok && result.data.name).toBe('Γιώργος Bcc: spam@kako.test E2E')
    expect(singleLine(' α \n\t β ')).toBe('α β')
    expect(multiLine('α  \r\n\r\n\r\n\r\nβ ')).toBe('α\n\nβ')
  })

  it('άγνωστη ή πειραγμένη υπηρεσία: απλώς αγνοείται', () => {
    const result = parseInquiry({ ...valid, service: '../admin' })
    expect(result.ok && result.data.serviceSlug).toBeNull()
  })

  it('διαβάζει και FormData (όπως στέλνει ο browser)', () => {
    const form = new FormData()
    for (const [key, value] of Object.entries(valid)) form.set(key, value)
    expect(parseInquiry(form).ok).toBe(true)
  })
})

describe('Κωδικός αποστολής (διπλή αποστολή, κύμα 9.12)', () => {
  it('νέος κωδικός: μοναδικός σε κάθε κλήση και πάντα έγκυρος', () => {
    const ids = new Set(Array.from({ length: 50 }, () => newRequestId()))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(parseRequestId(id)).toBe(id)
  })

  it('μόνο γράμματα, αριθμοί και παύλες, 8 έως 64 χαρακτήρες', () => {
    expect(parseRequestId(' 0b6f3a52-1c3e-4f0e-9d5b-6e2d7b8c9a10 ')).toBe(
      '0b6f3a52-1c3e-4f0e-9d5b-6e2d7b8c9a10',
    )
    expect(parseRequestId('')).toBeNull()
    expect(parseRequestId('short')).toBeNull()
    expect(parseRequestId('x'.repeat(65))).toBeNull()
    expect(parseRequestId("abc' OR 1=1 --")).toBeNull()
    expect(parseRequestId(null)).toBeNull()
  })
})

describe('Προσυμπλήρωση από τη διεύθυνση', () => {
  it('το είδος με ελληνικές λέξεις στη διεύθυνση', () => {
    expect(inquiryHref('quote', 'lebites')).toBe('/epikoinonia?eidos=prosfora&ypiresia=lebites')
    expect(inquiryHref('repair')).toBe('/epikoinonia?eidos=vlavi')
    expect(kindFromParam('erotisi')).toBe('question')
    expect(kindFromParam('kati')).toBeNull()
    expect(kindFromParam(undefined)).toBeNull()
  })

  it('η σελίδα είναι δεσμευμένη διαδρομή και μπαίνει στο sitemap', () => {
    expect(RESERVED_PAGE_SLUGS).toContain('epikoinonia')
    expect(STATIC_PATHS).toContain('/epikoinonia')
  })

  it('ο αριθμός αιτήματος που βλέπει ο πελάτης', () => {
    expect(inquiryReference(42)).toBe('#42')
  })
})

describe('Spam χωρίς CAPTCHA', () => {
  const now = 1_766_300_000_000

  it('εισιτήριο: γνήσιο και στον σωστό χρόνο', () => {
    const token = createFormToken(SECRET, now)
    expect(checkFormToken(token, SECRET, now + MIN_FILL_MS)).toBe('ok')
    expect(checkFormToken(token, SECRET, now + MIN_FILL_MS - 1)).toBe('too-fast')
    expect(checkFormToken(token, SECRET, now + MAX_FILL_MS + 1)).toBe('expired')
  })

  it('εισιτήριο: πλαστό, πειραγμένο ή με άλλο μυστικό απορρίπτεται', () => {
    const token = createFormToken(SECRET, now)
    const [issuedAt, signature] = token.split('.')
    const later = now + 60_000
    // Αλλαγή της ώρας χωρίς νέα υπογραφή (π.χ. ένα bot που "παλιώνει" το εισιτήριο).
    expect(checkFormToken(`${Number(issuedAt) - 60_000}.${signature}`, SECRET, later)).toBe(
      'invalid',
    )
    expect(checkFormToken(createFormToken('allo-mystiko', now), SECRET, later)).toBe('invalid')
    for (const bad of [null, '', 'abc', `${issuedAt}.`, `${issuedAt}.${signature}x`]) {
      expect(checkFormToken(bad, SECRET, later)).toBe('invalid')
    }
  })

  it('αποτύπωμα IP: σταθερό, μη αναστρέψιμο, διαφορετικό ανά μυστικό', () => {
    const hash = hashIp('203.0.113.7', SECRET)
    expect(hash).toMatch(/^[a-f0-9]{32}$/)
    expect(hashIp('203.0.113.7', SECRET)).toBe(hash)
    expect(hashIp('203.0.113.8', SECRET)).not.toBe(hash)
    expect(hashIp('203.0.113.7', 'allo-mystiko')).not.toBe(hash)
    expect(hash).not.toContain('203')
  })

  it('η IP του επισκέπτη, και πίσω από proxy', () => {
    const headers = (values: Record<string, string>) => new Headers(values)
    expect(clientIp(headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7')
    expect(clientIp(headers({ 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2')
    expect(clientIp(headers({}))).toBe('unknown')
  })

  it('μηνύματα γεμάτα links ή κώδικα HTML: διαφήμιση', () => {
    expect(countLinks('δείτε www.a.gr και https://b.gr/x')).toBe(2)
    expect(looksLikeSpam(testInquiry.message)).toBe(false)
    expect(looksLikeSpam('http://a.gr http://b.gr http://c.gr')).toBe(true)
    expect(looksLikeSpam('φθηνά <a href="http://x">εδώ</a>')).toBe(true)
    expect(looksLikeSpam('[url=http://x]εδώ[/url]')).toBe(true)
  })
})

describe('Τα email του αιτήματος', () => {
  const data: InquiryEmailData = {
    id: 42,
    kind: 'repair',
    name: '<script>alert(1)</script> E2E',
    phone: '690 123 4567',
    email: 'pelatis@vardalis.test',
    area: 'Νίκαια',
    serviceTitle: 'Συντήρηση λέβητα',
    message: 'Ο λέβητας δεν ανάβει.\nΔείχνει E10.',
    page: '/epikoinonia',
  }

  it('ειδοποίηση εταιρείας: θέμα, όλα τα στοιχεία, link στο CMS, απάντηση στον πελάτη', () => {
    const mail = companyEmail(data, {
      to: 'info@vardalis.test',
      siteUrl: 'https://vardalisgaz.gr/',
    })
    expect(mail.to).toBe('info@vardalis.test')
    expect(mail.replyTo).toBe('pelatis@vardalis.test')
    expect(mail.subject).toBe('Νέο αίτημα #42: Βλάβη ή επισκευή από <script>alert(1)</script> E2E')
    expect(mail.text).toContain('Τηλέφωνο: 690 123 4567')
    expect(mail.text).toContain('Υπηρεσία: Συντήρηση λέβητα')
    expect(mail.text).toContain('https://vardalisgaz.gr/admin/collections/inquiries/42')
    expect(mail.html).toContain('href="tel:6901234567"')
    expect(mail.html).toContain('Ο λέβητας δεν ανάβει.<br>Δείχνει E10.')
  })

  it('ασφάλεια: τα στοιχεία του πελάτη δεν εκτελούνται ποτέ ως HTML', () => {
    const mail = companyEmail(data, { to: 'info@vardalis.test', siteUrl: 'https://vardalisgaz.gr' })
    expect(mail.html).not.toContain('<script>')
    expect(mail.html).toContain('&lt;script&gt;')
    expect(escapeHtml(`"'&<>`)).toBe('&quot;&#39;&amp;&lt;&gt;')
  })

  it('επιβεβαίωση πελάτη: αριθμός αιτήματος και τηλέφωνο για ό,τι επείγει', () => {
    const mail = customerEmail(data, { siteName: 'Vardalis Gaz', phone: '210 123 4567' })
    expect(mail?.to).toBe('pelatis@vardalis.test')
    expect(mail?.subject).toBe('Λάβαμε το αίτημά σας #42 | Vardalis Gaz')
    expect(mail?.text).toContain('καλέστε μας στο 210 123 4567')
    expect(mail?.text).toContain('Αριθμός αιτήματος: #42')
  })

  it('χωρίς email πελάτη: καμία επιβεβαίωση, και η "Απάντηση" δεν πάει πουθενά λάθος', () => {
    const noEmail = { ...data, email: null }
    expect(customerEmail(noEmail, { siteName: 'Vardalis Gaz', phone: null })).toBeNull()
    expect(
      companyEmail(noEmail, { to: 'info@vardalis.test', siteUrl: 'x' }).replyTo,
    ).toBeUndefined()
  })
})

describe('Ρυθμίσεις SMTP', () => {
  const base = {
    DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/db',
    PAYLOAD_SECRET: 'x'.repeat(32),
  }
  const smtp = {
    SMTP_HOST: 'smtp.example.com',
    SMTP_USER: 'no-reply@vardalisgaz.gr',
    SMTP_PASS: 'κωδικός-δοκιμής',
    EMAIL_FROM: 'no-reply@vardalisgaz.gr',
  }

  it('χωρίς SMTP: τα email πάνε στην κονσόλα (κανένας adapter)', () => {
    const env = parseEnv(base)
    expect(isEmailConfigured(env)).toBe(false)
    expect(emailAdapter(env)).toBeUndefined()
  })

  it('με όλα τα στοιχεία: ρυθμισμένο, θύρα 587 από προεπιλογή', () => {
    const env = parseEnv({ ...base, ...smtp })
    expect(isEmailConfigured(env)).toBe(true)
    expect(env.SMTP_PORT).toBeUndefined()
    expect(parseEnv({ ...base, ...smtp, SMTP_PORT: '465' }).SMTP_PORT).toBe(465)
  })

  it('μισή ρύθμιση ή λάθος τιμές: σταματά με καθαρό μήνυμα', () => {
    expect(() => parseEnv({ ...base, SMTP_HOST: 'smtp.example.com' })).toThrow(
      /Λείπουν: SMTP_USER, SMTP_PASS, EMAIL_FROM/,
    )
    expect(() => parseEnv({ ...base, ...smtp, SMTP_PORT: 'abc' })).toThrow(/SMTP_PORT/)
    expect(() => parseEnv({ ...base, ...smtp, EMAIL_FROM: 'oxi-email' })).toThrow(/EMAIL_FROM/)
  })
})

describe('Καταχώριση αιτήματος (πραγματικό Payload)', () => {
  let payload: Payload
  let serviceId: number
  let originalContact: { emails: unknown; phones: unknown }
  const start = Date.now()
  /** Κάθε test με δική του "IP", ώστε το όριο να μετρά μόνο τα δικά του. */
  let ipCounter = 0
  const nextIp = () => `198.51.100.${++ipCounter}`

  /** Φόρμα με έγκυρο εισιτήριο (φορτώθηκε πριν από 10 δευτερόλεπτα). */
  function form(values: Record<string, string> = {}, issuedAt = start - 10_000) {
    const data = new FormData()
    for (const [key, value] of Object.entries({ ...valid, page: '/epikoinonia', ...values })) {
      data.set(key, value)
    }
    if (!('token' in values)) data.set('token', createFormToken(SECRET, issuedAt))
    return data
  }
  const submit = (data: FormData, ip = nextIp()) =>
    submitInquiry(data, { payload, secret: SECRET, ip, now: start })

  beforeAll(async () => {
    payload = await getPayload({ config })
    serviceId = await seedInquiries()
    const contact = await payload.findGlobal({ slug: 'contact', depth: 0 })
    originalContact = { emails: contact.emails, phones: contact.phones }
    await payload.updateGlobal({
      slug: 'contact',
      data: {
        emails: [{ email: testInquiry.companyEmail }],
        phones: [{ number: '210 123 4567' }],
      },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  afterAll(async () => {
    if (originalContact) {
      await payload.updateGlobal({
        slug: 'contact',
        data: originalContact as { emails: []; phones: [] },
      })
    }
    await resetInquiries()
  })

  it('έγκυρο αίτημα: αποθηκεύεται "Νέο", με την υπηρεσία και ΧΩΡΙΣ την IP', async () => {
    const result = await submit(form(), '203.0.113.7')
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.reference).toBe(`#${result.id}`)

    const doc = await payload.findByID({ collection: 'inquiries', id: result.id, depth: 0 })
    expect(doc).toMatchObject({
      kind: 'quote',
      name: testInquiry.name,
      email: testInquiry.email,
      service: serviceId,
      status: 'new',
      emailStatus: 'pending',
      page: '/epikoinonia',
      ipHash: hashIp('203.0.113.7', SECRET),
    })
    expect(JSON.stringify(doc)).not.toContain('203.0.113.7')
  })

  it('διπλή αποστολή με τον ίδιο κωδικό: ΕΝΑ αίτημα, ίδια επιβεβαίωση', async () => {
    const requestId = newRequestId()
    const name = 'Διπλό κλικ E2E'
    const first = await submit(form({ name, requestId }))
    expect(first.status).toBe('ok')
    if (first.status !== 'ok') return

    // Δεύτερη φορά (π.χ. επανάληψη μετά από timeout): "duplicate", ίδιο αίτημα.
    const again = await submit(form({ name, requestId }))
    expect(again).toEqual({
      status: 'duplicate',
      id: first.id,
      reference: first.reference,
      phone: first.phone,
      email: first.email,
    })
    const { totalDocs } = await payload.count({
      collection: 'inquiries',
      where: { name: { equals: name } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })

  it('διπλή αποστολή ταυτόχρονα: ο μοναδικός κωδικός της βάσης κρατά ΕΝΑ αίτημα', async () => {
    const requestId = newRequestId()
    const name = 'Ταυτόχρονο διπλό E2E'
    const results = await Promise.all([
      submit(form({ name, requestId })),
      submit(form({ name, requestId })),
    ])
    expect(results.map((result) => result.status).sort()).toEqual(['duplicate', 'ok'])
    const { totalDocs } = await payload.count({
      collection: 'inquiries',
      where: { name: { equals: name } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })

  it('διαφορετικός ή κανένας κωδικός: κάθε αποστολή είναι νέο αίτημα', async () => {
    const name = 'Δύο αιτήματα E2E'
    expect((await submit(form({ name, requestId: newRequestId() }))).status).toBe('ok')
    expect((await submit(form({ name, requestId: newRequestId() }))).status).toBe('ok')
    expect((await submit(form({ name }))).status).toBe('ok')
    expect((await submit(form({ name, requestId: 'άκυρο' }))).status).toBe('ok')
    const { totalDocs } = await payload.count({
      collection: 'inquiries',
      where: { name: { equals: name } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(4)
  })

  it('παγίδα συμπληρωμένη: "επιτυχία" για το bot, τίποτα στη βάση', async () => {
    const name = 'Bot παγίδας E2E'
    expect(await submit(form({ name, website: 'https://spam.test' }))).toEqual({ status: 'spam' })
    const { totalDocs } = await payload.count({
      collection: 'inquiries',
      where: { name: { equals: name } },
    })
    expect(totalDocs).toBe(0)
  })

  it('εισιτήριο: λείπει, βιαστικό ή παλιό, με τα στοιχεία στη θέση τους', async () => {
    const missing = form({ token: '' })
    expect(await submit(missing)).toMatchObject({ status: 'retry', message: RETRY_MESSAGE })
    expect(await submit(form({}, start - 1_000))).toMatchObject({
      status: 'retry',
      message: RETRY_MESSAGE,
      values: { name: testInquiry.name },
    })
    expect(await submit(form({}, start - MAX_FILL_MS - 1))).toMatchObject({
      status: 'retry',
      message: EXPIRED_MESSAGE,
    })
  })

  it('λάθη στα στοιχεία: πρώτα αυτά (όλα μαζί), πριν από κάθε άλλο έλεγχο', async () => {
    const result = await submit(form({ phone: '12', token: '' }))
    expect(result.status).toBe('invalid')
    expect(result.status === 'invalid' && Object.keys(result.errors)).toEqual(['phone'])
  })

  it('μήνυμα-διαφήμιση: σώζεται ως "Spam" για έλεγχο, χωρίς email', async () => {
    const name = 'Διαφημιστής E2E'
    const message = 'Φθηνά: http://a.test http://b.test http://c.test'
    expect(await submit(form({ name, message }))).toEqual({ status: 'spam' })
    const { docs } = await payload.find({
      collection: 'inquiries',
      where: { name: { equals: name } },
    })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ status: 'spam', emailStatus: 'skipped' })
  })

  it(`όριο: έως ${RATE_LIMIT.max} αιτήματα ανά σύνδεση μέσα σε 10 λεπτά`, async () => {
    const ip = '192.0.2.50'
    for (let index = 0; index < RATE_LIMIT.max; index += 1) {
      expect((await submit(form(), ip)).status).toBe('ok')
    }
    expect(await submit(form(), ip)).toMatchObject({ status: 'limited', message: LIMITED_MESSAGE })
    // Άλλη σύνδεση: κανένα πρόβλημα.
    expect((await submit(form())).status).toBe('ok')
  })

  it('email: ειδοποίηση στο email του CMS και επιβεβαίωση στον πελάτη', async () => {
    const send = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    const result = await submit(form())
    if (result.status !== 'ok') throw new Error(result.status)

    expect(
      await deliverInquiryEmails(payload, result.id, { siteUrl: 'https://vardalisgaz.gr' }),
    ).toBe('sent')
    const recipients = send.mock.calls.map(([message]) => (message as { to: string }).to).sort()
    expect(recipients).toEqual([testInquiry.companyEmail, testInquiry.email].sort())
    const company = send.mock.calls
      .map(([message]) => message as { to: string; subject: string; text: string })
      .find((message) => message.to === testInquiry.companyEmail)
    expect(company?.subject).toContain(`#${result.id}`)
    expect(company?.text).toContain(`Υπηρεσία: ${testInquiry.service.title}`)

    const doc = await payload.findByID({ collection: 'inquiries', id: result.id })
    expect(doc.emailStatus).toBe('sent')
  })

  it('email: αν πέσει ο server email, το αίτημα μένει και φαίνεται τι απέτυχε', async () => {
    const result = await submit(form())
    if (result.status !== 'ok') throw new Error(result.status)
    vi.spyOn(payload.logger, 'error').mockImplementation(() => undefined)

    vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('SMTP εκτός λειτουργίας'))
    expect(await deliverInquiryEmails(payload, result.id, { siteUrl: 'x' })).toBe('failed')

    vi.spyOn(payload, 'sendEmail')
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('λάθος διεύθυνση πελάτη'))
    expect(await deliverInquiryEmails(payload, result.id, { siteUrl: 'x' })).toBe('partial')

    const doc = await payload.findByID({ collection: 'inquiries', id: result.id })
    expect(doc).toMatchObject({ emailStatus: 'partial', status: 'new' })
  })

  it('email: χωρίς email στο CMS και χωρίς email πελάτη, δεν στέλνεται τίποτα', async () => {
    await payload.updateGlobal({ slug: 'contact', data: { emails: [] } })
    try {
      const send = vi.spyOn(payload, 'sendEmail')
      const result = await submit(form({ email: '' }))
      if (result.status !== 'ok') throw new Error(result.status)
      expect(await deliverInquiryEmails(payload, result.id, { siteUrl: 'x' })).toBe('skipped')
      expect(send).not.toHaveBeenCalled()
    } finally {
      await payload.updateGlobal({
        slug: 'contact',
        data: { emails: [{ email: testInquiry.companyEmail }] },
      })
    }
  })

  it('δικαιώματα: ο επισκέπτης δεν διαβάζει ούτε γράφει αιτήματα (ούτε μέσω API)', async () => {
    await expect(payload.find({ collection: 'inquiries', overrideAccess: false })).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'inquiries',
        overrideAccess: false,
        data: {
          kind: 'quote',
          name: 'Εισβολέας E2E',
          phone: '6901234567',
          message: 'x'.repeat(20),
          status: 'new',
        },
      }),
    ).rejects.toThrow()
  })
})
