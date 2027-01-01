/**
 * Ρυθμίσεις Next.js.
 */
import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { ADMIN_CSP, securityHeaders } from './src/lib/security-headers'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Στατικό demo στο GitHub Pages (κύμα 9.10, scripts/demo.mjs): το site
// ζει κάτω από /vardalis-gaz και δεν υπάρχει server. Στο κανονικό site
// και οι δύο τιμές είναι κενές και δεν αλλάζουν τίποτα.
const demoBasePath = process.env.DEMO_BASE_PATH || ''
const isDemo = process.env.NEXT_PUBLIC_DEMO === '1'

const nextConfig: NextConfig = {
  // Στο demo όλες οι διευθύνσεις (σελίδες, JS, CSS) ξεκινούν από /vardalis-gaz.
  ...(demoBasePath ? { basePath: demoBasePath } : {}),
  // Το ίδιο basePath για τα αρχεία του public/ (lib/asset-url.ts, κύμα 9.14).
  env: { NEXT_PUBLIC_BASE_PATH: demoBasePath },
  // Φάκελος του build. Τα E2E tests χρησιμοποιούν δικό τους (.next-e2e),
  // ώστε να τρέχουν ΠΑΡΑΛΛΗΛΑ με το "pnpm dev": το Next 16 επιτρέπει
  // μόνο έναν dev server ανά φάκελο build.
  distDir: process.env.NEXT_DIST_DIR || '.next',

  // Αυτόνομο build για το Docker: στο .next/standalone μπαίνει ένα server.js
  // με μόνο τα πακέτα που χρειάζονται, για μικρό production image.
  output: 'standalone',

  // Χωρίς το "X-Powered-By: Next.js": δεν λέμε στους επιτιθέμενους τι τρέχουμε.
  poweredByHeader: false,

  // Security headers σε ΚΑΘΕ απάντηση (lib/security-headers.ts). Το
  // Content-Security-Policy των σελίδων μπαίνει από το src/proxy.ts (με
  // νέο nonce κάθε φορά). Το admin έχει δικό του, πιο χαλαρό για τα scripts.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders(process.env.NODE_ENV === 'production'),
      },
      {
        source: '/admin/:path*',
        headers: [{ key: 'Content-Security-Policy', value: ADMIN_CSP }],
      },
    ]
  },

  images: {
    // Το <Image> σερβίρει κάθε εικόνα σε AVIF (το μικρότερο) ή WebP, ανάλογα
    // με το τι υποστηρίζει ο browser του επισκέπτη, στο μέγεθος της οθόνης του.
    formats: ['image/avif', 'image/webp'],
    // Στο demo οι εικόνες σερβίρονται όπως είναι: η βελτιστοποίηση θέλει server.
    unoptimized: isDemo,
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
