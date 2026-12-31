// ESLint (flat config) για το Vardalis Gaz.
// Χρησιμοποιούμε απευθείας τα flat configs του eslint-config-next 16,
// χωρίς το παλιό FlatCompat (@eslint/eslintrc), που το template εισάγει
// χωρίς να το έχει δηλώσει ως dependency και άρα σπάει με το pnpm.
import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  // Κανόνες Next.js + Core Web Vitals (π.χ. σωστή χρήση <Image>, <Link>).
  ...nextVitals,
  // Κανόνες TypeScript.
  ...nextTs,
  {
    rules: {
      // Προειδοποιήσεις (όχι σφάλματα) για πράγματα που μερικές φορές χρειάζονται.
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      // Αχρησιμοποίητες μεταβλητές: επιτρέπονται μόνο αν ξεκινούν με "_".
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  // Αρχεία που δεν ελέγχονται: build output και αρχεία που παράγει το Payload.
  globalIgnores([
    '.next/**',
    '.next-e2e/**',
    '.next-demo/**',
    'demo-dist/**',
    'node_modules/**',
    'playwright-report/**',
    'test-results/**',
    '.lighthouseci/**',
    'src/payload-types.ts',
    'src/payload-generated-schema.ts',
    'src/app/(payload)/admin/importMap.js',
    // Παράγονται από το Payload (pnpm migrate:create).
    'src/migrations/**',
  ]),
])
