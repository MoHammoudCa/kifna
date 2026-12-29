// Draws every mood of both people into public/faces, and the app icons.
// SVG for the page, PNG for the phone widgets. Run it after changing a look in src/config.js.
import { mkdirSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { moods, people } from '../src/config.js'
import { face } from '../src/faces.js'

const out = new URL('../public/', import.meta.url)
const png = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng()

mkdirSync(new URL('faces/', out), { recursive: true })
for (const p of people) {
  for (const m of moods) {
    const svg = face(m.id, m.tint, p.look)
    writeFileSync(new URL(`faces/${p.id}-${m.id}.svg`, out), svg)
    writeFileSync(new URL(`faces/${p.id}-${m.id}.png`, out), png(svg, 300))
  }
}

const inside = (p, x, y) => `<svg x="${x}" y="${y}" width="62" height="62" viewBox="0 0 100 100">${face('good', 'none', p.look)}</svg>`
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#FFC9D6"/>${inside(people[0], 2, 9)}${inside(people[1], 36, 31)}</svg>`
writeFileSync(new URL('icon.svg', out), icon)
for (const size of [180, 192, 512]) writeFileSync(new URL(`icon-${size}.png`, out), png(icon, size))
console.log(`${moods.length * people.length} faces drawn`)
