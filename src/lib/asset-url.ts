/**
 * Η διεύθυνση ενός στατικού αρχείου του φακέλου public/ (π.χ. /3d/lab.exr,
 * /brand/logo-primary.svg).
 *
 * Στο κανονικό site είναι η ίδια. Στο στατικό demo (GitHub Pages, κύμα 9.10)
 * το site ζει κάτω από /vardalis-gaz, οπότε μπαίνει μπροστά το basePath
 * (NEXT_PUBLIC_BASE_PATH, από το next.config.ts).
 */
export function assetUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${path}`
}
