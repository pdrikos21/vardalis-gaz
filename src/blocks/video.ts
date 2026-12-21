import type { Block } from 'payload'

import { parseVideoUrl } from '../lib/embeds'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Video από YouTube ή Vimeo. Δεν φορτώνει ΤΙΠΟΤΑ από τον πάροχο μέχρι να
 * πατήσει ο επισκέπτης "Αναπαραγωγή": η σελίδα μένει γρήγορη και κανένα
 * δεδομένο δεν φεύγει σε τρίτους χωρίς λόγο.
 */
export const VideoBlock: Block = {
  slug: 'video',
  interfaceName: 'VideoBlock',
  labels: { singular: 'Video', plural: 'Video' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'url',
      label: 'Διεύθυνση video',
      type: 'text',
      required: true,
      admin: {
        description:
          'Από τη γραμμή διευθύνσεων του browser, π.χ. https://www.youtube.com/watch?v=... ή https://vimeo.com/...',
      },
      validate: (value: unknown) =>
        typeof value === 'string' && parseVideoUrl(value)
          ? true
          : 'Γράψε διεύθυνση video από το YouTube ή το Vimeo.',
    },
    {
      name: 'videoTitle',
      label: 'Τίτλος video',
      type: 'text',
      required: true,
      maxLength: 80,
      admin: { description: 'Για το κουμπί "Αναπαραγωγή" και τους αναγνώστες οθόνης.' },
    },
    {
      name: 'poster',
      label: 'Εικόνα εξωφύλλου',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Προαιρετικό: φαίνεται πριν την αναπαραγωγή. Χωρίς εικόνα: σκούρο φόντο με τον τίτλο.',
      },
    },
    toneField('night'),
  ],
}
