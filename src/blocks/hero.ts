import type { Block } from 'payload'

import { HOTSPOT_DEFAULTS, HOTSPOT_PARTS } from '../components/site/hero3d/layout'

import { actionsField } from './shared'

/** Τα ονόματα των εξαρτημάτων της 3D εγκατάστασης, για το admin. */
const PART_LABELS: Record<(typeof HOTSPOT_PARTS)[number], string> = {
  boiler: 'Λέβητας',
  pump: 'Κυκλοφορητής',
  vessel: 'Δοχείο διαστολής',
  gauge: 'Μανόμετρο',
  gasValve: 'Βάνα αερίου',
  pipes: 'Σωληνώσεις',
}

/** Η εικόνα του hero είναι φωτογραφία (και όχι 3D ή σχέδιο); */
const showsPhoto = (data: { variant?: string; visual?: string } | undefined) =>
  data?.variant !== 'simple' && (data?.visual ?? 'image') === 'image'

/** Το hero δείχνει την εγκατάσταση (3D ή σχέδιο), με hotspots; */
const showsInstallation = (data: { variant?: string; visual?: string } | undefined) =>
  data?.variant !== 'simple' && (data?.visual === 'engine' || data?.visual === 'blueprint')

/**
 * Hero: η πρώτη ενότητα μιας σελίδας. Ο τίτλος της είναι ο κύριος τίτλος
 * (h1) όταν το block είναι πρώτο στη σελίδα.
 */
export const HeroBlock: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  labels: { singular: 'Hero (εισαγωγή)', plural: 'Hero (εισαγωγή)' },
  fields: [
    {
      name: 'variant',
      label: 'Παραλλαγή',
      type: 'select',
      defaultValue: 'split',
      required: true,
      options: [
        { label: 'Κείμενο και φωτογραφία', value: 'split' },
        { label: 'Σκούρο, τεχνικό ύφος', value: 'night' },
        { label: 'Μόνο κείμενο', value: 'simple' },
      ],
    },
    {
      // Κύμα 9.14: τι δείχνει το hero δίπλα (ή πίσω από) τον τίτλο.
      name: 'visual',
      label: 'Εικόνα',
      type: 'select',
      defaultValue: 'image',
      required: true,
      options: [
        { label: 'Φωτογραφία', value: 'image' },
        { label: '3D εγκατάσταση (με στατική εικόνα για κινητά)', value: 'engine' },
        { label: 'Τεχνικό σχέδιο', value: 'blueprint' },
      ],
      admin: {
        condition: (_, siblingData) => siblingData?.variant !== 'simple',
        description:
          'Η 3D εγκατάσταση και το σχέδιο πιάνουν όλο το πλάτος στις μεγάλες οθόνες. Η 3D σκηνή φορτώνει μόνο σε ικανούς υπολογιστές, αλλιώς φαίνεται η στατική της εικόνα.',
      },
    },
    {
      name: 'heading',
      label: 'Τίτλος',
      type: 'text',
      required: true,
      maxLength: 90,
      admin: { description: 'Σύντομος και συγκεκριμένος. Έως 90 χαρακτήρες.' },
    },
    {
      name: 'lead',
      label: 'Εισαγωγικό κείμενο',
      type: 'textarea',
      maxLength: 240,
    },
    {
      name: 'image',
      label: 'Φωτογραφία',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) => showsPhoto(siblingData),
        description: 'Οριζόντια φωτογραφία, ιδανικά 1600x1200 ή μεγαλύτερη.',
      },
    },
    {
      // Κύμα 9.11: άλλη λήψη για το κινητό (art direction). Η οριζόντια
      // φωτογραφία, κομμένη σε στενή οθόνη, συχνά χάνει το θέμα της.
      name: 'mobileImage',
      label: 'Φωτογραφία για κινητό (προαιρετικό)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) => showsPhoto(siblingData) && Boolean(siblingData?.image),
        description:
          'Κάθετη λήψη για οθόνες έως 767 px, ιδανικά 1000x1250 (αναλογία 4:5). Αν λείπει, το κινητό δείχνει την κύρια φωτογραφία.',
      },
    },
    {
      // Κύμα 9.14: τα σημεία πληροφοριών πάνω στην εγκατάσταση. Χωρίς δικά
      // σας, εμφανίζονται τα έτοιμα κείμενα για όλα τα εξαρτήματα.
      name: 'hotspots',
      label: 'Σημεία πληροφοριών',
      type: 'array',
      maxRows: HOTSPOT_PARTS.length,
      labels: { singular: 'Σημείο', plural: 'Σημεία' },
      // Κάθε εξάρτημα μία φορά.
      validate: (value: unknown) => {
        const parts = Array.isArray(value)
          ? value.map((row) => (row as { part?: string }).part).filter(Boolean)
          : []
        return new Set(parts).size === parts.length || 'Κάθε εξάρτημα μπορεί να έχει ένα σημείο.'
      },
      admin: {
        condition: (_, siblingData) => showsInstallation(siblingData),
        initCollapsed: true,
        description:
          'Προαιρετικό. Αν μείνει κενό, εμφανίζονται τα έτοιμα κείμενα για λέβητα, κυκλοφορητή, δοχείο, μανόμετρο, βάνα αερίου και σωληνώσεις.',
      },
      fields: [
        {
          name: 'part',
          label: 'Εξάρτημα',
          type: 'select',
          required: true,
          options: HOTSPOT_PARTS.map((part) => ({ label: PART_LABELS[part], value: part })),
        },
        {
          name: 'title',
          label: 'Τίτλος',
          type: 'text',
          required: true,
          maxLength: 40,
          admin: { placeholder: HOTSPOT_DEFAULTS.boiler.title },
        },
        {
          name: 'text',
          label: 'Κείμενο',
          type: 'textarea',
          required: true,
          maxLength: 160,
        },
      ],
    },
    actionsField(),
    {
      name: 'showEmergency',
      label: 'Κουμπί "Βλάβες 24/7" (από την Επικοινωνία)',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'measure',
      label: 'Γραμμή διάστασης (προαιρετικό)',
      type: 'text',
      maxLength: 40,
      admin: { description: 'Μια μέτρηση με νόημα, π.χ. "Από το 1998" ή "24 ώρες, 7 ημέρες".' },
    },
  ],
}
