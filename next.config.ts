/**
 * Ρυθμίσεις Next.js.
 */
import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Φάκελος του build. Τα E2E tests χρησιμοποιούν δικό τους (.next-e2e),
  // ώστε να τρέχουν ΠΑΡΑΛΛΗΛΑ με το "pnpm dev": το Next 16 επιτρέπει
  // μόνο έναν dev server ανά φάκελο build.
  distDir: process.env.NEXT_DIST_DIR || '.next',

  // Αυτόνομο build για το Docker: στο .next/standalone μπαίνει ένα server.js
  // με μόνο τα πακέτα που χρειάζονται, για μικρό production image.
  output: 'standalone',

  images: {
    // Το <Image> σερβίρει κάθε εικόνα σε AVIF (το μικρότερο) ή WebP, ανάλογα
    // με το τι υποστηρίζει ο browser του επισκέπτη, στο μέγεθος της οθόνης του.
    formats: ['image/avif', 'image/webp'],
    // Επιτρέπει στο <Image> να βελτιστοποιεί τα αρχεία που σερβίρει το Payload.
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },

  // Επιτρέπει imports με κατάληξη .js να βρίσκουν αρχεία .ts/.tsx (ESM στυλ).
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },

  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
