/**
 * Ενσωματώσεις από άλλα sites (video, χάρτης), με σεβασμό στην ιδιωτικότητα:
 * το site ΔΕΝ φορτώνει τίποτα από YouTube, Vimeo ή OpenStreetMap μέχρι να
 * το ζητήσει ο επισκέπτης (κουμπί "Αναπαραγωγή" / "Εμφάνιση χάρτη").
 * Έτσι δεν φεύγουν δεδομένα του επισκέπτη σε τρίτους χωρίς λόγο (GDPR) και
 * η σελίδα μένει γρήγορη.
 * Καθαρές συναρτήσεις: ελέγχονται με unit tests.
 */

export type VideoProvider = 'youtube' | 'vimeo'

export interface VideoRef {
  provider: VideoProvider
  id: string
}

/** Τα ids του YouTube: ακριβώς 11 χαρακτήρες (γράμματα, αριθμοί, "-", "_"). */
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

/**
 * Διεύθυνση video (όπως την αντιγράφει κανείς από τον browser) -> πάροχος
 * και id. Δέχεται youtube.com/watch?v=, youtu.be/, youtube.com/shorts/,
 * youtube.com/embed/, vimeo.com/<id> και player.vimeo.com/video/<id>.
 * Οτιδήποτε άλλο: null.
 */
export function parseVideoUrl(value: string | null | undefined): VideoRef | null {
  if (!value) return null
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.replace(/^(www\.|m\.)/, '')
  const parts = url.pathname.split('/').filter(Boolean)

  let youtube: string | null | undefined
  if (host === 'youtu.be') youtube = parts[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    youtube =
      parts[0] === 'watch'
        ? url.searchParams.get('v')
        : ['shorts', 'embed', 'live'].includes(parts[0] ?? '')
          ? parts[1]
          : null
  }
  if (youtube !== undefined) {
    return youtube && YOUTUBE_ID.test(youtube) ? { provider: 'youtube', id: youtube } : null
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = host === 'player.vimeo.com' ? (parts[0] === 'video' ? parts[1] : null) : parts[0]
    return id && /^\d+$/.test(id) ? { provider: 'vimeo', id } : null
  }
  return null
}

/**
 * Η διεύθυνση του player, που φορτώνεται ΜΟΝΟ μετά το πάτημα (autoplay).
 * YouTube: youtube-nocookie.com (χωρίς cookies πριν την αναπαραγωγή).
 * Vimeo: dnt=1 (χωρίς παρακολούθηση).
 */
export function videoEmbedUrl({ provider, id }: VideoRef): string {
  return provider === 'youtube'
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
    : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`
}

/** Πόσο "κοντά" δείχνει ο χάρτης. */
export type MapZoom = 'neighborhood' | 'city' | 'region'

/** Μισό ύψος του πλαισίου (σε μοίρες πλάτους) και το αντίστοιχο zoom του OSM. */
const ZOOM: Record<MapZoom, { span: number; level: number }> = {
  neighborhood: { span: 0.006, level: 15 },
  city: { span: 0.025, level: 13 },
  region: { span: 0.1, level: 11 },
}

const round = (value: number) => Math.round(value * 100000) / 100000

/**
 * Ο χάρτης του OpenStreetMap γύρω από την έδρα, με πινέζα στο σημείο.
 * Το πλαίσιο είναι πιο φαρδύ απ' ό,τι ψηλό (όπως ο χάρτης στη σελίδα, 4:3),
 * και στο γεωγραφικό πλάτος της Αθήνας 1 μοίρα μήκους είναι ~0.8 της
 * μοίρας πλάτους: γι' αυτό το μήκος πολλαπλασιάζεται επί 1.6.
 */
export function mapEmbedUrl(latitude: number, longitude: number, zoom: MapZoom = 'city'): string {
  const { span } = ZOOM[zoom]
  const bbox = [
    round(longitude - span * 1.6),
    round(latitude - span),
    round(longitude + span * 1.6),
    round(latitude + span),
  ].join(',')
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${round(latitude)},${round(longitude)}`
}

/** Ο ίδιος χάρτης σε νέα καρτέλα (και για όσους δεν θέλουν ενσωμάτωση). */
export function mapLinkUrl(latitude: number, longitude: number, zoom: MapZoom = 'city'): string {
  const lat = round(latitude)
  const lon = round(longitude)
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${ZOOM[zoom].level}/${lat}/${lon}`
}
