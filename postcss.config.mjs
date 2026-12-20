/**
 * PostCSS: το Next.js το χρησιμοποιεί για να επεξεργαστεί το CSS.
 * Εδώ ενεργοποιεί το Tailwind CSS v4 (παράγει μόνο τις κλάσεις που
 * χρησιμοποιούνται πραγματικά στον κώδικα, οπότε το CSS μένει μικρό).
 */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
