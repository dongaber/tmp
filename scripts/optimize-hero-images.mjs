/**
 * Оптимизация рендеров Hero: PNG → AVIF + WebP в нескольких ширинах.
 *
 *   node scripts/optimize-hero-images.mjs
 *
 * Исходники (public/images/hero/*.png) не изменяются. Холст НЕ обрезается:
 * все рендеры сняты одной камерой, и совпадение кадров нужно сценам с
 * переходами между слоями. Результат: public/images/hero/optimized/.
 */
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, parse } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'hero')
const OUT = join(ROOT, 'optimized')
const WIDTHS = [800, 1200, 1672]

mkdirSync(OUT, { recursive: true })

const sources = readdirSync(ROOT).filter((f) => f.endsWith('.png'))
for (const file of sources) {
  const { name } = parse(file)
  const input = sharp(join(ROOT, file))
  const { width: srcWidth } = await input.metadata()

  for (const w of WIDTHS.filter((w) => w <= srcWidth)) {
    const base = input.clone().resize({ width: w, withoutEnlargement: true })
    const avif = join(OUT, `${name}-${w}.avif`)
    const webp = join(OUT, `${name}-${w}.webp`)
    await base.clone().avif({ quality: 58, effort: 6 }).toFile(avif)
    await base.clone().webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(webp)
    const kb = (p) => `${Math.round(statSync(p).size / 1024)} КБ`
    console.log(`${name} ${w}w  avif ${kb(avif)}  webp ${kb(webp)}`)
  }
}
