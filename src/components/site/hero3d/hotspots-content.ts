/**
 * Τα κείμενα των σημείων πληροφοριών (hotspots) του hero (κύμα 9.14): του
 * admin αν υπάρχουν, αλλιώς τα έτοιμα για όλα τα εξαρτήματα. Καθαρή
 * συνάρτηση, με unit tests.
 */
import type { HeroBlock } from '@/payload-types'

import type { HotspotItem } from './Hotspots'
import { HOTSPOT_DEFAULTS, HOTSPOT_PARTS } from './layout'

export function heroHotspots(list: HeroBlock['hotspots']): HotspotItem[] {
  const own = (list ?? []).filter((item) => item.title?.trim() && item.text?.trim())
  if (own.length > 0) {
    return own.map((item) => ({ id: item.part, title: item.title.trim(), text: item.text.trim() }))
  }
  return HOTSPOT_PARTS.map((part) => ({ id: part, ...HOTSPOT_DEFAULTS[part] }))
}
