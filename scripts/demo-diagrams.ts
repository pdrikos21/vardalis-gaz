/**
 * Τα ενδεικτικά τεχνικά σχέδια του στατικού demo (κύμα 9.12, pnpm demo:seed).
 *
 * Απλά σχέδια σε ύφος μηχανολογικού σχεδίου (λευκό χαρτί με πλέγμα, μαύρες
 * γραμμές, χρωματιστές σωληνώσεις), ένα για κάθε είδος υπηρεσίας: φυσικό
 * αέριο, θέρμανση, κλιματισμός, υδραυλικά, πισίνα. ΧΩΡΙΣ κείμενο μέσα στην
 * εικόνα: η γραμματοσειρά δεν είναι ίδια σε κάθε υπολογιστή, και η λεζάντα
 * της σελίδας ("Ενδεικτικό σχέδιο") λέει ό,τι χρειάζεται.
 *
 * Επιστρέφει SVG (1600x1200, αναλογία 4:3). Το demo:seed το κάνει PNG με
 * το sharp και το ανεβάζει στα πολυμέσα.
 */

export const DIAGRAM_KINDS = ['gas', 'heating', 'cooling', 'plumbing', 'pool'] as const
export type DiagramKind = (typeof DIAGRAM_KINDS)[number]

/** Τι δείχνει κάθε σχέδιο (το κείμενο alt της εικόνας). */
export const DIAGRAM_ALT: Record<DiagramKind, string> = {
  gas: 'Σχέδιο σύνδεσης με φυσικό αέριο: αγωγός στον δρόμο, μετρητής στην πρόσοψη, σωλήνωση ως τον λέβητα και την κουζίνα.',
  heating:
    'Σχέδιο κεντρικής θέρμανσης: λέβητας στο ισόγειο, σωληνώσεις προσαγωγής και επιστροφής προς τα θερμαντικά σώματα.',
  cooling:
    'Σχέδιο κλιματιστικού: εσωτερική μονάδα στον τοίχο, ψυκτικές σωληνώσεις μέσα από τον τοίχο προς την εξωτερική μονάδα.',
  plumbing:
    'Σχέδιο υδραυλικής εγκατάστασης: μετρητής νερού, κεντρική σωλήνωση, θερμοσίφωνας και παροχές σε νιπτήρα, ντους και WC.',
  pool: 'Σχέδιο πισίνας σε τομή: λεκάνη με νερό, σκίμερ, αντλία και φίλτρο στο μηχανοστάσιο, με τις σωληνώσεις τους.',
}

const NIGHT = '#0c192c'
const PIPE = '#103d77'
const STEEL = '#56677d'
const GAS = '#f2c230'
const HOT = '#c8501e'
const GRID = '#e6ecf3'

/** Χαρτί με πλέγμα (κάθε 40 px, πιο έντονο κάθε 200 px). */
function paper(): string {
  const lines: string[] = []
  for (let x = 0; x <= 1600; x += 40) {
    lines.push(`<path d="M${x} 0V1200" stroke="${GRID}" stroke-width="${x % 200 ? 1 : 2}"/>`)
  }
  for (let y = 0; y <= 1200; y += 40) {
    lines.push(`<path d="M0 ${y}H1600" stroke="${GRID}" stroke-width="${y % 200 ? 1 : 2}"/>`)
  }
  return `<rect width="1600" height="1200" fill="#fff"/>${lines.join('')}`
}

/** Γραμμή σχεδίου (περίγραμμα κτιρίου, συσκευές). */
function draw(d: string, width = 6): string {
  return `<path d="${d}" fill="none" stroke="${NIGHT}" stroke-width="${width}" stroke-linejoin="miter" stroke-linecap="square"/>`
}

/** Σωλήνωση σε χρώμα (με λεπτό σκούρο περίγραμμα για να ξεχωρίζει). */
function pipe(d: string, color: string, width = 12, dashed = false): string {
  const dash = dashed ? ' stroke-dasharray="26 16"' : ''
  return (
    `<path d="${d}" fill="none" stroke="${NIGHT}" stroke-width="${width + 4}" stroke-linejoin="round"${dash}/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"${dash}/>`
  )
}

/** Συσκευή: λευκό ορθογώνιο με περίγραμμα. */
function box(x: number, y: number, w: number, h: number, radius = 8): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="#fff" stroke="${NIGHT}" stroke-width="6"/>`
}

function circle(cx: number, cy: number, r: number, fill = '#fff', width = 6): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${NIGHT}" stroke-width="${width}"/>`
}

/** Έδαφος: γραμμή με διαγραμμίσεις από κάτω. */
function ground(y: number, from = 80, to = 1520): string {
  const hatch: string[] = []
  for (let x = from; x < to; x += 40) hatch.push(`M${x} ${y + 4}l-24 30`)
  return draw(`M${from} ${y}H${to}`, 6) + draw(hatch.join(''), 3)
}

/** Θερμαντικό σώμα (καλοριφέρ) με κάθετα στοιχεία. */
function radiator(x: number, y: number, w = 200, h = 90): string {
  const fins: string[] = []
  for (let fx = x + 25; fx < x + w; fx += 25) fins.push(`M${fx} ${y + 10}V${y + h - 10}`)
  return box(x, y, w, h, 6) + draw(fins.join(''), 3)
}

const drawings: Record<DiagramKind, () => string> = {
  gas: () =>
    paper() +
    ground(880) +
    // Το σπίτι: τοίχοι, στέγη, όροφος.
    draw('M700 880V380H1400V880M660 400L1050 160L1440 400') +
    draw('M700 640H1400', 4) +
    // Ο αγωγός του δικτύου κάτω από τον δρόμο.
    pipe('M80 1000H1520', GAS, 22) +
    // Παροχή προς τον μετρητή στην πρόσοψη.
    pipe('M650 1000V820', GAS) +
    box(600, 700, 100, 120) +
    circle(650, 750, 26) +
    draw('M650 750l14-14', 4) +
    // Βάνα στην παροχή (σύμβολο "παπιγιόν").
    `<path d="M626 900l48 28v-56z M674 900l-48 28v-56z" fill="${NIGHT}"/>` +
    // Εσωτερική σωλήνωση προς τον λέβητα και την κουζίνα.
    pipe('M650 700V670H910V700', GAS) +
    pipe('M910 670H1225V760', GAS) +
    box(860, 700, 100, 150) +
    circle(910, 760, 22) +
    draw('M880 820h60', 4) +
    box(1150, 760, 150, 120, 6) +
    circle(1190, 760, 16, NIGHT, 0) +
    circle(1260, 760, 16, NIGHT, 0),

  heating: () =>
    paper() +
    ground(1040) +
    // Τομή διώροφου σπιτιού με καμινάδα.
    draw('M300 1040V340H1300V1040M260 360L800 120L1340 360') +
    draw('M300 690H1300', 4) +
    draw('M1050 250V170H1120V300', 5) +
    // Λέβητας στο ισόγειο, με καπναγωγό προς τα έξω.
    box(360, 820, 120, 180) +
    circle(420, 880, 24) +
    draw('M390 960h60', 4) +
    pipe('M420 820V770H300', STEEL, 10) +
    // Θερμαντικά σώματα.
    radiator(900, 880) +
    radiator(900, 545) +
    radiator(500, 545) +
    // Προσαγωγή (μπλε).
    pipe('M480 900H900', PIPE) +
    pipe('M840 900V590H900', PIPE) +
    pipe('M840 590H700', PIPE) +
    // Επιστροφή (γκρι, διακεκομμένη).
    pipe('M480 975H1140V945H1100', STEEL, 10, true) +
    pipe('M1140 945V610H1100', STEEL, 10, true) +
    pipe('M500 610H460V820', STEEL, 10, true),

  cooling: () =>
    paper() +
    ground(1050, 80, 1520) +
    // Ο εξωτερικός τοίχος σε τομή (με διαγράμμιση).
    `<rect x="900" y="160" width="70" height="890" fill="#fff" stroke="${NIGHT}" stroke-width="6"/>` +
    draw(Array.from({ length: 22 }, (_, i) => `M900 ${200 + i * 40}l70 -40`).join(''), 2) +
    // Εσωτερική μονάδα με περσίδες.
    box(380, 300, 480, 130, 26) +
    draw('M420 400H820M440 415H800', 3) +
    // Εξωτερική μονάδα σε βάση, με ανεμιστήρα και γρίλια.
    box(1060, 610, 380, 290, 10) +
    circle(1190, 755, 105) +
    draw('M1190 650V860M1085 755H1295M1116 681l148 148M1264 681l-148 148', 3) +
    draw('M1340 650V860M1370 650V860M1400 650V860', 3) +
    draw('M970 920H1440M1000 920L1060 980M1410 920L1350 980', 5) +
    // Ψυκτικές σωληνώσεις μέσα από τον τοίχο (υγρό / αέριο).
    pipe('M860 345H1010V690H1060', PIPE, 10) +
    pipe('M860 380H990V730H1060', STEEL, 10),

  plumbing: () =>
    paper() +
    ground(1000) +
    draw('M120 1000V300', 6) +
    // Μετρητής νερού και κεντρική σωλήνωση.
    circle(220, 900, 46) +
    draw('M220 900l22-22', 4) +
    pipe('M80 900H174', PIPE) +
    pipe('M266 900H1360', PIPE) +
    // Νιπτήρας.
    pipe('M500 900V700', PIPE, 10) +
    draw('M410 700H600L575 770H435Z', 6) +
    draw('M520 700V650H480', 5) +
    // Θερμοσίφωνας και ζεστό νερό (πορτοκαλί).
    box(640, 560, 120, 300, 40) +
    pipe('M700 900V860', PIPE, 10) +
    pipe('M640 620H560V650H530', HOT, 10) +
    pipe('M760 600H880V390', HOT, 10) +
    // Ντους.
    pipe('M940 900V390', PIPE, 10) +
    draw('M860 390H990M900 390V350H940', 5) +
    draw('M880 420v40M910 420v55M940 420v40M970 420v55', 3) +
    // WC.
    pipe('M1260 900V760', PIPE, 10) +
    draw('M1200 760H1330V840H1290V940H1230V840H1200Z', 6),

  pool: () =>
    paper() +
    ground(420) +
    // Η λεκάνη σε τομή, με το νερό.
    `<path d="M200 420V860H1100V420" fill="#eaf3fb" stroke="${NIGHT}" stroke-width="8"/>` +
    draw('M200 470H1100', 3) +
    draw('M240 520q30-16 60 0t60 0M520 600q30-16 60 0t60 0M820 540q30-16 60 0t60 0', 3) +
    // Σκίμερ στην επιφάνεια και ακροφύσιο επιστροφής.
    box(1060, 440, 40, 60, 4) +
    box(1084, 760, 16, 40, 2) +
    // Μηχανοστάσιο: αντλία και φίλτρο.
    draw('M1180 520H1500V940H1180Z', 6) +
    circle(1280, 840, 46) +
    draw('M1252 840h56', 4) +
    box(1360, 620, 90, 260, 40) +
    // Αναρρόφηση (μπλε), επιστροφή (γκρι), πυθμένας.
    pipe('M1100 470H1150V840H1234', PIPE, 10) +
    pipe('M1326 840H1360', PIPE, 10) +
    pipe('M1405 620V580H1125V780H1100', STEEL, 10, true) +
    pipe('M650 860V920H1280V886', PIPE, 10),
}

/** Το SVG ενός σχεδίου. */
export function diagramSvg(kind: DiagramKind): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">${drawings[kind]()}</svg>`
}

/** Ποιο σχέδιο ταιριάζει σε μια υπηρεσία (από τον τίτλο της και της κατηγορίας της). */
export function diagramFor(text: string): DiagramKind {
  const value = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  if (/πισιν/.test(value)) return 'pool'
  if (/κλιματ|ψυξ/.test(value)) return 'cooling'
  if (/αερι|gas/.test(value)) return 'gas'
  if (/θερμαν|λεβητ|καλοριφ|ενεργ|ηλιακ|ενδοδαπ/.test(value)) return 'heating'
  return 'plumbing'
}

/**
 * Τα σημεία πληροφοριών κάθε σχεδίου (κύμα 9.14): θέση σε ποσοστό του
 * πλάτους και του ύψους (ίδια σχέδια με το diagramSvg), τίτλος και εξήγηση.
 * Τα βλέπει ο επισκέπτης στη σελίδα έργου ("Το τεχνικό σχέδιο").
 */
export const DIAGRAM_POINTS: Record<
  DiagramKind,
  Array<{ x: number; y: number; title: string; text: string }>
> = {
  gas: [
    {
      x: 19,
      y: 83,
      title: 'Αγωγός δικτύου',
      text: 'Του διαχειριστή του δικτύου, κάτω από τον δρόμο.',
    },
    {
      x: 40.6,
      y: 75,
      title: 'Βάνα παροχής',
      text: 'Κλείνει με ένα τέταρτο της στροφής όλη την παροχή του κτιρίου.',
    },
    { x: 40.6, y: 62.5, title: 'Μετρητής', text: 'Στην πρόσοψη, προσβάσιμος για τις μετρήσεις.' },
    {
      x: 56.9,
      y: 64.6,
      title: 'Λέβητας',
      text: 'Καίει το αέριο και ζεσταίνει το νερό της θέρμανσης.',
    },
    {
      x: 76.6,
      y: 69,
      title: 'Κουζίνα',
      text: 'Με δική της βάνα, πάνω στην ίδια εσωτερική σωλήνωση.',
    },
  ],
  heating: [
    { x: 26.3, y: 75.8, title: 'Λέβητας', text: 'Στο ισόγειο, με καπναγωγό προς τα έξω.' },
    {
      x: 43.8,
      y: 75,
      title: 'Προσαγωγή',
      text: 'Το ζεστό νερό φεύγει από τον λέβητα προς τα σώματα.',
    },
    {
      x: 62.5,
      y: 77,
      title: 'Θερμαντικό σώμα',
      text: 'Με θερμοστατική κεφαλή, για θερμοκρασία ανά δωμάτιο.',
    },
    {
      x: 71,
      y: 81.3,
      title: 'Επιστροφή',
      text: 'Το κρύο πια νερό γυρνά στον λέβητα να ξαναζεσταθεί.',
    },
  ],
  cooling: [
    {
      x: 38.8,
      y: 30.4,
      title: 'Εσωτερική μονάδα',
      text: 'Ψηλά στον τοίχο, για ομοιόμορφη κατανομή του αέρα.',
    },
    {
      x: 62.5,
      y: 41.7,
      title: 'Ψυκτικές σωληνώσεις',
      text: 'Υγρό και αέριο ψυκτικό, μονωμένα, μέσα από τον τοίχο.',
    },
    {
      x: 74.4,
      y: 62.9,
      title: 'Εξωτερική μονάδα',
      text: 'Σε βάση, με ελεύθερο χώρο για τον αερισμό.',
    },
  ],
  plumbing: [
    {
      x: 13.8,
      y: 75,
      title: 'Μετρητής νερού',
      text: 'Η αρχή της εγκατάστασης, με γενικό διακόπτη.',
    },
    { x: 31.6, y: 61.3, title: 'Νιπτήρας', text: 'Κρύο και ζεστό νερό, με γωνιακούς διακόπτες.' },
    {
      x: 43.8,
      y: 59.2,
      title: 'Θερμοσίφωνας',
      text: 'Ζεσταίνει το νερό χρήσης για νιπτήρα και ντους.',
    },
    { x: 57.8, y: 32.5, title: 'Ντους', text: 'Με αναμικτική μπαταρία.' },
    { x: 79, y: 69.2, title: 'WC', text: 'Με δική του παροχή και διακόπτη.' },
  ],
  pool: [
    { x: 40.6, y: 54.2, title: 'Λεκάνη', text: 'Στεγανοποιημένη, με επένδυση της επιλογής σας.' },
    { x: 67.5, y: 39.2, title: 'Σκίμερ', text: 'Μαζεύει την επιφάνεια του νερού προς το φίλτρο.' },
    { x: 80, y: 70, title: 'Αντλία', text: 'Κυκλοφορεί το νερό μέσα από το φίλτρο.' },
    { x: 87.8, y: 62.5, title: 'Φίλτρο', text: 'Καθαρίζει το νερό πριν επιστρέψει στη λεκάνη.' },
  ],
}
