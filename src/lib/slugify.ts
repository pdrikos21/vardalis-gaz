/**
 * Μετατροπή κειμένου (και ελληνικού) σε "slug": το κομμάτι της διεύθυνσης
 * URL που ταυτοποιεί μια σελίδα, π.χ.
 *   "Εγκατάσταση φυσικού αερίου"  ->  "egkatastasi-fysikou-aeriou"
 *
 * Γιατί λατινικοί χαρακτήρες: τα ελληνικά στα URL γίνονται μη αναγνώσιμα
 * όταν αντιγράφονται (%CE%95%CE%B3...), ενώ τα greeklish slugs είναι
 * καθαρά, μοιράζονται εύκολα και τα διαβάζουν σωστά οι μηχανές αναζήτησης.
 *
 * Η μεταγραφή ακολουθεί τη φωνητική λογική του ΕΛΟΤ 743 (απλοποιημένη).
 */

// Δίψηφα που μεταγράφονται μαζί. Ελέγχονται ΠΡΙΝ από τα μεμονωμένα γράμματα.
const DIGRAPHS: Record<string, string> = {
  ου: 'ou',
  γγ: 'ng',
  γκ: 'gk',
  γξ: 'nx',
  γχ: 'nch',
  μπ: 'mp',
  ντ: 'nt',
}

const LETTERS: Record<string, string> = {
  α: 'a',
  β: 'v',
  γ: 'g',
  δ: 'd',
  ε: 'e',
  ζ: 'z',
  η: 'i',
  θ: 'th',
  ι: 'i',
  κ: 'k',
  λ: 'l',
  μ: 'm',
  ν: 'n',
  ξ: 'x',
  ο: 'o',
  π: 'p',
  ρ: 'r',
  σ: 's',
  ς: 's',
  τ: 't',
  υ: 'y',
  φ: 'f',
  χ: 'ch',
  ψ: 'ps',
  ω: 'o',
}

// Το "αυ"/"ευ" προφέρεται "αφ"/"εφ" πριν από άηχα σύμφωνα ή στο τέλος της
// λέξης (αυτόνομη -> aftonomi), αλλιώς "αβ"/"εβ" (αύριο -> avrio).
const VOICELESS = new Set(['θ', 'κ', 'ξ', 'π', 'σ', 'ς', 'τ', 'φ', 'χ', 'ψ'])

/** Μεταγράφει ελληνικό κείμενο σε λατινικούς χαρακτήρες. */
export function transliterateGreek(input: string): string {
  // Πεζά και χωρίς τόνους/διαλυτικά: το NFD χωρίζει το γράμμα από τον τόνο
  // και το regex σβήνει τα σημάδια.
  const text = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  let result = ''
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const pair = text.slice(i, i + 2)
    const next = text[i + 1]

    if ((char === 'α' || char === 'ε') && next === 'υ') {
      const after = text[i + 2]
      const voiceless = after === undefined || !/\p{L}/u.test(after) || VOICELESS.has(after)
      result += (char === 'α' ? 'a' : 'e') + (voiceless ? 'f' : 'v')
      i++
      continue
    }
    if (DIGRAPHS[pair]) {
      result += DIGRAPHS[pair]
      i++
      continue
    }
    result += LETTERS[char] ?? char
  }
  return result
}

/** Μέγιστο μήκος slug: αρκετό για περιγραφικούς τίτλους, χωρίς υπερβολικά URL. */
export const SLUG_MAX_LENGTH = 80

/**
 * Φτιάχνει slug από οποιοδήποτε κείμενο: greeklish, πεζά, μόνο a-z, 0-9 και
 * παύλες, χωρίς παύλες στην αρχή/στο τέλος ή διπλές.
 */
export function slugify(input: string): string {
  return transliterateGreek(input)
    .replace(/&/g, ' kai ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, '')
}
