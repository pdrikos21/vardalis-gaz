/**
 * Ρυθμίσεις Vitest για τα integration tests.
 */
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    // Περιβάλλον Node: τα integration tests τρέχουν κώδικα server (Payload,
    // βάση, sharp). Το jsdom (προσομοίωση browser) έσπαγε τον έλεγχο τύπου
    // αρχείων του Payload, γιατί τα Buffer του Node δεν αναγνωρίζονται εκεί.
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // Τα αρχεία τρέχουν ΕΝΑ-ΕΝΑ, όχι παράλληλα. Μοιράζονται την ίδια βάση
    // δοκιμών: αν ξεκινήσουν μαζί, το καθένα προσπαθεί να φτιάξει τους ίδιους
    // πίνακες ταυτόχρονα (σφάλμα "type ... already exists") και τα δεδομένα
    // του ενός μπορεί να επηρεάσουν το άλλο.
    fileParallelism: false,
  },
})
