/**
 * pnpm hero:poster (κύμα 9.14): ξαναφτιάχνει τις στατικές εικόνες του 3D
 * hero (public/3d/hero-*.webp) από την ίδια τη 3D σκηνή. Χρειάζεται μόνο
 * όταν αλλάξει η σκηνή (src/components/site/hero3d/).
 *
 * Πώς: ένας μικρός Vite server σερβίρει το scripts/hero-poster/, ο Chromium
 * του Playwright (ίδιος με τα E2E) ζωγραφίζει τη σκηνή σε κάθε μέγεθος (με
 * λογισμικό WebGL, ώστε να δουλεύει και χωρίς κάρτα γραφικών), και το sharp
 * τη σμικραίνει και τη σώζει ως WebP.
 *
 * Μεγέθη: η φαρδιά "σκηνή" του desktop (2,4:1) και το κουτί 4:3 του κινητού,
 * το καθένα σε δύο πλάτη (srcset).
 */
import { chromium } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** [όνομα, πλάτος σκηνής, ύψος σκηνής, πλάτη των αρχείων]. */
const POSTERS = [
  ['wide', 1920, 800, [1920, 1280]],
  ['box', 1200, 900, [1200, 800]],
]

const server = await createServer({
  root: path.join(root, 'scripts', 'hero-poster'),
  publicDir: path.join(root, 'public'),
  configFile: false,
  resolve: { alias: { '@': path.join(root, 'src') } },
  server: { port: 5199, strictPort: false, fs: { allow: [root] } },
  logLevel: 'warn',
})
await server.listen()
const origin = `http://localhost:${server.config.server.port}`

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const [name, width, height, widths] of POSTERS) {
    const page = await browser.newPage({ viewport: { width: width + 40, height: height + 40 } })
    page.on('pageerror', (error) => console.error(error))
    await page.goto(`${origin}/?width=${width}&height=${height}`)
    await page.waitForFunction(() => 'window' in globalThis && window.__poster, null, {
      timeout: 300000,
    })
    const dataUrl = await page.evaluate(() => window.__poster)
    const png = Buffer.from(dataUrl.split(',')[1], 'base64')
    for (const target of widths) {
      const file = path.join(root, 'public', '3d', `hero-${name}-${target}.webp`)
      const info = await sharp(png)
        .resize({ width: target })
        .webp({ quality: 80, effort: 6, smartSubsample: true })
        .toFile(file)
      console.log(
        `${path.relative(root, file)}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB`,
      )
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
