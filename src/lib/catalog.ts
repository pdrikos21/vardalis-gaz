/**
 * Ο "κατάλογος" του site: κατηγορίες, υπηρεσίες και έργα, όπως τα δείχνουν
 * οι σελίδες. Εδώ ΜΟΝΟ καθαρές συναρτήσεις (ομαδοποίηση, διαδρομή
 * κατηγοριών, ημερομηνίες), χωρίς βάση: ελέγχονται με unit tests.
 * Η ανάγνωση από τη βάση είναι στο get-content.ts.
 */
import type { Crumb } from './structured-data'
import { pathFor } from './routes'

/** Το id ενός εγγράφου σχέσης, που μπορεί να έρθει ως id ή ως ολόκληρο έγγραφο. */
export function relationId(value: unknown): number | null {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    return typeof id === 'number' ? id : null
  }
  return null
}

/** Τα ελάχιστα στοιχεία μιας κατηγορίας για τις σελίδες. */
export interface CategoryItem {
  id: number
  title: string
  slug: string
  parent: number | null
  description: string | null
}

/** Τα ελάχιστα στοιχεία μιας υπηρεσίας για τις κάρτες. */
export interface ServiceItem {
  id: number
  title: string
  slug: string
  excerpt: string | null
  category: number | null
}

/** Μια κύρια κατηγορία με όλες τις υπηρεσίες της (και των υποκατηγοριών της). */
export interface CategoryGroup {
  category: CategoryItem
  services: Array<{ service: ServiceItem; subcategory: CategoryItem | null }>
}

/** Η κύρια (ριζική) κατηγορία μιας κατηγορίας, ακολουθώντας τους γονείς. */
export function rootCategory(
  id: number,
  byId: Map<number, CategoryItem>,
): CategoryItem | undefined {
  let current = byId.get(id)
  // Όριο βημάτων: προστασία αν κάποτε υπάρξει κύκλος (το CMS τον απαγορεύει).
  for (let step = 0; current?.parent && step < 20; step++) {
    const parent = byId.get(current.parent)
    if (!parent) break
    current = parent
  }
  return current
}

/**
 * Οι υπηρεσίες ανά κύρια κατηγορία, με τη σειρά του CMS. Οι υπηρεσίες μιας
 * υποκατηγορίας μπαίνουν στην κύρια κατηγορία της, με την υποκατηγορία ως
 * πληροφορία. Κατηγορίες χωρίς υπηρεσίες δεν εμφανίζονται.
 */
export function groupServicesByCategory(
  categories: CategoryItem[],
  services: ServiceItem[],
): CategoryGroup[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const groups = new Map<number, CategoryGroup>()
  for (const category of categories) {
    if (!category.parent) groups.set(category.id, { category, services: [] })
  }
  for (const service of services) {
    if (service.category === null) continue
    const own = byId.get(service.category)
    const root = rootCategory(service.category, byId)
    if (!own || !root) continue
    groups.get(root.id)?.services.push({
      service,
      subcategory: own.id === root.id ? null : own,
    })
  }
  return [...groups.values()].filter((group) => group.services.length > 0)
}

/** Οι γονείς μιας κατηγορίας, από την κύρια προς την πιο κοντινή. */
export function categoryAncestors(
  category: CategoryItem,
  byId: Map<number, CategoryItem>,
): CategoryItem[] {
  const ancestors: CategoryItem[] = []
  let parentId = category.parent
  while (parentId && ancestors.length < 20) {
    const parent = byId.get(parentId)
    if (!parent) break
    ancestors.unshift(parent)
    parentId = parent.parent
  }
  return ancestors
}

/** Όλα τα id μιας κατηγορίας και των υποκατηγοριών της (σε κάθε βάθος). */
export function categoryWithDescendants(id: number, categories: CategoryItem[]): number[] {
  const result = [id]
  for (let index = 0; index < result.length && result.length < 200; index++) {
    for (const category of categories) {
      if (category.parent === result[index] && !result.includes(category.id)) {
        result.push(category.id)
      }
    }
  }
  return result
}

/** Η αρχή κάθε διαδρομής πλοήγησης (breadcrumbs). */
export const HOME_CRUMB: Crumb = { label: 'Αρχική', href: '/' }
export const SERVICES_CRUMB: Crumb = { label: 'Υπηρεσίες', href: '/ypiresies' }
export const PROJECTS_CRUMB: Crumb = { label: 'Έργα', href: '/erga' }

/** Breadcrumbs μιας κατηγορίας ή υπηρεσίας: Αρχική / Υπηρεσίες / κατηγορίες... */
export function categoryCrumbs(trail: CategoryItem[]): Crumb[] {
  return [
    HOME_CRUMB,
    SERVICES_CRUMB,
    ...trail.map((category) => ({
      label: category.title,
      href: pathFor('service-categories', category.slug),
    })),
  ]
}

/** Μήνας και έτος στα ελληνικά, π.χ. "Μάρτιος 2026" (ώρα Ελλάδας). */
export function formatMonthYear(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('el-GR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Athens',
  }).format(date)
}

/** Μόνο το έτος, για τις κάρτες έργων ("Νίκαια, 2026"). */
export function formatYear(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('el-GR', { year: 'numeric', timeZone: 'Europe/Athens' }).format(
    date,
  )
}

/** Ελληνικός πληθυντικός με αριθμό, π.χ. plural(1, 'έργο', 'έργα') -> "1 έργο". */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** Οι επιλογές του block "Πλέγμα υπηρεσιών". */
export interface ServicePick {
  source?: 'all' | 'category' | 'manual' | null
  categoryId?: number | null
  serviceIds?: number[]
  limit?: number | null
}

/**
 * Ποιες υπηρεσίες δείχνει το block "Πλέγμα υπηρεσιών". Οι υπηρεσίες
 * έρχονται ήδη φιλτραρισμένες (μόνο δημοσιευμένες), οπότε μια επιλεγμένη
 * υπηρεσία που έγινε πρόχειρο απλώς λείπει.
 *  - Όλες / μιας κατηγορίας (και των υποκατηγοριών της): με τη σειρά του CMS.
 *  - Επιλεγμένες: με τη σειρά που τις έβαλε ο συντάκτης.
 */
export function pickServices(
  pick: ServicePick,
  services: ServiceItem[],
  categories: CategoryItem[],
): ServiceItem[] {
  const limit = Math.min(Math.max(pick.limit ?? 6, 1), 12)
  if (pick.source === 'manual') {
    const byId = new Map(services.map((service) => [service.id, service]))
    return (pick.serviceIds ?? []).flatMap((id) => byId.get(id) ?? []).slice(0, 9)
  }
  if (pick.source === 'category') {
    if (!pick.categoryId) return []
    const ids = new Set(categoryWithDescendants(pick.categoryId, categories))
    return services
      .filter((service) => service.category !== null && ids.has(service.category))
      .slice(0, limit)
  }
  return services.slice(0, limit)
}
