/**
 * Tests για τα δομικά στοιχεία (components/ui): σωστό HTML, προσβασιμότητα
 * και κλάσεις. Τα components αποδίδονται σε HTML στον server
 * (renderToStaticMarkup), χωρίς browser: γρήγορο και σταθερό.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import {
  Button,
  ButtonLink,
  buttonClasses,
  Card,
  Dimension,
  Field,
  Icon,
  iconNames,
  Section,
} from '@/components/ui'
import { cn } from '@/lib/cn'

/** Συντομογραφία: component -> HTML. */
const html = (element: React.ReactElement) => renderToStaticMarkup(element)
const h = React.createElement

describe('cn', () => {
  it('ενώνει κλάσεις και αγνοεί τα κενά', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b')
  })
})

describe('Button / ButtonLink', () => {
  it('κάθε παραλλαγή έχει δικά της χρώματα', () => {
    const variants = [
      'primary',
      'secondary',
      'outline',
      'ghost',
      'contact',
      'emergency',
      'inverse',
    ] as const
    const classes = variants.map((variant) => buttonClasses({ variant }))
    expect(new Set(classes).size).toBe(variants.length)
  })

  it('ελάχιστο ύψος για δάχτυλο: 48px (md) και 56px (lg)', () => {
    expect(buttonClasses({ size: 'md' })).toContain('min-h-12')
    expect(buttonClasses({ size: 'lg' })).toContain('min-h-14')
  })

  it('το κίτρινο (βλάβες) έχει σκούρο κείμενο', () => {
    expect(buttonClasses({ variant: 'emergency' })).toContain('text-night')
  })

  it('<Button> είναι type="button" από προεπιλογή (δεν υποβάλλει φόρμα κατά λάθος)', () => {
    expect(html(h(Button, { children: 'Μενού' }))).toMatch(/^<button type="button"/)
    expect(html(h(Button, { type: 'submit', children: 'Αποστολή' }))).toMatch(
      /^<button type="submit"/,
    )
  })

  it('εσωτερικός σύνδεσμος: <a> με τη διαδρομή', () => {
    const out = html(h(ButtonLink, { href: '/ypiresies/lebites', children: 'Λέβητες' }))
    expect(out).toMatch(/^<a /)
    expect(out).toContain('href="/ypiresies/lebites"')
    expect(out).not.toContain('target=')
  })

  it('tel: είναι απλό <a>, χωρίς νέα καρτέλα', () => {
    const out = html(h(ButtonLink, { href: 'tel:+302101234567', icon: 'phone', children: 'Κλήση' }))
    expect(out).toContain('href="tel:+302101234567"')
    expect(out).not.toContain('target=')
    // Το εικονίδιο είναι διακοσμητικό: το όνομα του κουμπιού είναι το κείμενο.
    expect(out).toContain('aria-hidden="true"')
  })

  it('εξωτερικό site: νέα καρτέλα με ασφαλές rel', () => {
    const out = html(
      h(ButtonLink, { href: 'https://example.com', external: true, children: 'Χάρτης' }),
    )
    expect(out).toContain('target="_blank"')
    expect(out).toContain('rel="noopener noreferrer"')
  })
})

describe('Icon', () => {
  it.each(iconNames)('%s: SVG 24x24, διακοσμητικό από προεπιλογή', (name) => {
    const out = html(h(Icon, { name }))
    expect(out).toContain('viewBox="0 0 24 24"')
    expect(out).toContain('aria-hidden="true"')
    expect(out).toMatch(/<path d="M/)
  })

  it('με title γίνεται εικόνα με όνομα', () => {
    const out = html(h(Icon, { name: 'clock', title: 'Ωράριο' }))
    expect(out).toContain('role="img"')
    expect(out).toContain('aria-label="Ωράριο"')
    expect(out).not.toContain('aria-hidden')
  })
})

describe('Field', () => {
  it('η ετικέτα συνδέεται με το πεδίο', () => {
    const out = html(h(Field, { label: 'Όνομα', name: 'name', required: true }))
    const id = out.match(/<input[^>]* id="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(out).toContain(`for="${id}"`)
    expect(out).not.toContain('aria-invalid')
  })

  it('με σφάλμα: aria-invalid και σύνδεση με το μήνυμα', () => {
    const out = html(
      h(Field, { label: 'Τηλέφωνο', name: 'phone', type: 'tel', error: 'Λάθος τηλέφωνο.' }),
    )
    expect(out).toContain('aria-invalid="true"')
    const describedBy = out.match(/aria-describedby="([^"]+)"/)?.[1]
    expect(out).toContain(`id="${describedBy}"`)
    expect(out).toContain('Λάθος τηλέφωνο.')
    // Κινητό: αριθμητικό πληκτρολόγιο για τηλέφωνο.
    expect(out).toContain('inputMode="tel"')
  })

  it('βοήθεια και σφάλμα διαβάζονται και τα δύο', () => {
    const out = html(h(Field, { label: 'Email', name: 'email', hint: 'Βοήθεια', error: 'Σφάλμα' }))
    const ids = out.match(/aria-describedby="([^"]+)"/)?.[1].split(' ')
    expect(ids).toHaveLength(2)
  })

  it('σημειώνει τα προαιρετικά πεδία, όχι τα υποχρεωτικά', () => {
    expect(html(h(Field, { label: 'Email', name: 'email' }))).toContain('(προαιρετικό)')
    expect(html(h(Field, { label: 'Όνομα', name: 'n', required: true }))).not.toContain(
      'προαιρετικό',
    )
  })

  it('multiline: textarea', () => {
    expect(html(h(Field, { label: 'Μήνυμα', name: 'm', type: 'multiline' }))).toContain('<textarea')
  })
})

describe('Section', () => {
  it('ο τίτλος ονομάζει την ενότητα (aria-labelledby)', () => {
    const out = html(h(Section, { title: 'Υπηρεσίες', id: 'ypiresies' }))
    expect(out).toContain('aria-labelledby="ypiresies-title"')
    expect(out).toContain('<h2 id="ypiresies-title">Υπηρεσίες</h2>')
  })

  it('η σκούρα ενότητα παίρνει τα χρώματα του .on-night', () => {
    expect(html(h(Section, { tone: 'night', title: 'Footer' }))).toContain('on-night')
  })

  it('χωρίς τίτλο δεν έχει aria-labelledby', () => {
    expect(html(h(Section, null, 'περιεχόμενο'))).not.toContain('aria-labelledby')
  })
})

describe('Card', () => {
  it('με href: ο σύνδεσμος είναι μόνο ο τίτλος, απλωμένος σε όλη την κάρτα', () => {
    const out = html(h(Card, { title: 'Λέβητες', href: '/ypiresies/lebites' }, 'Κείμενο'))
    const links = out.match(/<a /g) ?? []
    expect(links).toHaveLength(1)
    expect(out).toMatch(/<a [^>]*href="\/ypiresies\/lebites"[^>]*>Λέβητες<\/a>/)
    expect(out).toContain('after:absolute')
  })

  it('χωρίς href: καμία ετικέτα <a>', () => {
    expect(html(h(Card, { title: 'Πιστοποιήσεις' }))).not.toContain('<a ')
  })
})

describe('Dimension', () => {
  it('οι γραμμές είναι αόρατες στους αναγνώστες οθόνης, η τιμή όχι', () => {
    const out = html(h(Dimension, { label: 'Από το 1998' }))
    expect(out).toContain('Από το 1998')
    expect(out.match(/aria-hidden="true"/g)?.length).toBe(4)
  })
})
