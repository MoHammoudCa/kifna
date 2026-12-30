// Draws a person in a mood, as SVG text. Used by scripts/make-faces.mjs, which saves the pictures.
import { more as added } from './more-faces.js'

const INK = '#3A2430'

const line = (d, color = INK, width = 2.4) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const shape = (d, color) => `<path d="${d}" fill="${color}"/>`
const both = (draw) => draw(40) + draw(60)
const heart = (x, y, size, color = '#E8436A') =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0 5C-9 -1 -5 -7 0 -3C5 -7 9 -1 0 5Z" fill="${color}"/>`
const zed = (x, y, s) => line(`M${x} ${y}h${s}l-${s} ${s}h${s}`, '#4C5FA8', 2.2)
const puff = (d) => line(d, '#C23B33', 2.8)

const eyes = {
  dot: (l) => both((x) => `<circle cx="${x}" cy="55" r="3.4" fill="${l.eyes}"/><circle cx="${x + 1.1}" cy="53.9" r="1.1" fill="#fff"/>`),
  happy: () => both((x) => line(`M${x - 4} 56q4 -6 8 0`)),
  shut: () => both((x) => line(`M${x - 4} 55q4 4 8 0`)),
  star: () => both((x) => `<path transform="translate(${x} 54)" d="M0 -7L2 -2.2L7 -2L3 1.4L4.4 6.4L0 3.6L-4.4 6.4L-3 1.4L-7 -2L-2 -2.2Z" fill="#F2A900"/>`),
  heart: () => both((x) => heart(x, 55, 1)),
  wide: (l) => both((x) => `<circle cx="${x}" cy="54" r="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="${x}" cy="54" r="2" fill="${l.eyes}"/>`),
  half: (l) => both((x) => `<circle cx="${x}" cy="56" r="3.4" fill="${l.eyes}"/><rect x="${x - 5}" y="50.5" width="10" height="5" fill="${l.skin}"/>` + line(`M${x - 4.5} 55.5h9`, INK, 2) + line(`M${x - 3} 62q3 2 6 0`, '#B98478', 1.4)),
  aside: (l) => both((x) => `<circle cx="${x}" cy="55" r="5.4" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="${x + 2.4}" cy="53" r="2.2" fill="${l.eyes}"/>` + line(`M${x - 5} 51.5h10`, INK, 2)),
  big: (l) => both((x) => `<circle cx="${x}" cy="55" r="5" fill="${l.eyes}"/><circle cx="${x + 1.6}" cy="53" r="1.8" fill="#fff"/>`),
}

const mouths = {
  grin: shape('M39 64Q50 81 61 64Z', '#A3283C') + shape('M45 71Q50 68 55 71Q50 75 45 71Z', '#F58A97'),
  smile: line('M42 66Q50 73 58 66'),
  flat: line('M43 69h14'),
  side: line('M45 70q6 -1 11 -3'),
  frown: line('M43 72Q50 65 57 72'),
  yawn: '<ellipse cx="50" cy="70" rx="5.5" ry="7" fill="#A3283C"/>',
  tiny: '<ellipse cx="50" cy="69" rx="3" ry="2.6" fill="#A3283C"/>',
  wavy: line('M41 70q3 -4 6 0t6 0t6 0'),
  yum: line('M41 65Q50 73 59 65') + shape('M51 69.5Q58 67.5 57 74Q52 77 51 69.5Z', '#F0707F'),
}

// [eyes, mouth, brows as outer and inner height, anything extra]
const drawn = {
  great: ['star', 'grin'],
  good: ['happy', 'smile', [46, 45]],
  okay: ['dot', 'flat', [47, 46]],
  loved: ['heart', 'smile', null, heart(15, 28, 1.1) + heart(86, 42, 0.8)],
  hungry: ['big', 'yum', [46, 45], shape('M70 74L94 78L76 97Z', '#F7C548') + line('M70 74L94 78', '#C77B35', 5) + '<circle cx="79" cy="83" r="2.4" fill="#D2402F"/><circle cx="85" cy="83" r="2" fill="#D2402F"/>'],
  sleepy: ['shut', 'tiny', null, zed(77, 24, 8) + zed(86, 13, 6)],
  tired: ['half', 'yawn'],
  bored: ['aside', 'side', null, [70, 78, 86].map((x) => `<circle cx="${x}" cy="17" r="2.6" fill="#3E8A83"/>`).join('')],
  stressed: ['wide', 'wavy', [44, 41], line('M36 11q4 -6 8 0t8 0t8 0', '#D9542B', 2.6)],
  annoyed: ['dot', 'frown', [46, 50], puff('M12 46q-6 -4 -2 -9') + puff('M88 46q6 -4 2 -9')],
  low: ['big', 'frown', [48, 44], shape('M36 62Q30 71 36 73Q42 71 36 62Z', '#4FA3DC')],
  sick: ['half', 'wavy', null, line('M56 70L76 62', '#fff', 5) + line('M57 69.6L68 65.2', '#D8453E', 2)],
}

const parts = (list) => list.map(([kind, ...v]) =>
  kind === 'l' ? line(...v) : kind === 's' ? shape(...v) : `<ellipse cx="${v[0]}" cy="${v[1]}" rx="${v[2]}" ry="${v[4]}" fill="${v[3]}"/>`).join('')

export function face(moodId, tint, look) {
  const extra = added[moodId]
  const [eye, mouth, brows, more = ''] = extra ? [extra.eyes, extra.mouth, extra.brows, parts(extra.extra)] : drawn[moodId]
  const girl = look.style === 'girl'
  const has = (x) => look.extras.includes(x)
  let s = `<circle cx="50" cy="50" r="48" fill="${tint}"/>`
  s += girl
    ? shape('M22 52Q19 18 50 17Q81 18 78 52Q78 72 84 84Q70 92 50 90Q30 92 16 84Q22 72 22 52Z', look.hair)
    : `<circle cx="23" cy="57" r="5" fill="${look.skin}"/><circle cx="77" cy="57" r="5" fill="${look.skin}"/>`
  if (has('necklace')) s += line('M38 80Q50 95 62 80', '#D9A321', 2.4)
  s += `<circle cx="50" cy="54" r="27" fill="${look.skin}"/>`
  if (has('beard')) s += shape('M23.4 58Q27 81 50 81Q73 81 76.6 58Q73 66 64 63Q50 58 36 63Q27 66 23.4 58Z', look.hair) + '<ellipse cx="50" cy="69" rx="13" ry="7" fill="' + look.skin + '"/>'
  const cheek = extra?.cheek || (moodId === 'sick' ? '#A9C77B' : '#F4A3A0')
  s += [32, 68].map((x) => `<ellipse cx="${x}" cy="64" rx="4.5" ry="3" fill="${cheek}"/>`).join('')
  s += girl
    ? shape('M22 54Q20 22 50 22Q80 22 78 54Q73 44 62 33Q46 44 22 54Z', look.hair)
    : shape('M22 52Q16 18 46 17Q52 11 60 17Q84 20 78 52Q76 42 70 37Q54 42 38 34Q28 40 22 52Z', look.hair)
  if (has('bow')) s += '<g transform="translate(73 28) rotate(20)"><path d="M0 0L-9 -6V6ZM0 0L9 -6V6Z" fill="#F0709A"/><circle r="2.8" fill="#C93F6E"/></g>'
  s += typeof eye === 'string' ? eyes[eye](look) : parts(eye)
  if (girl && extra?.lashes !== false && !['heart', 'star'].includes(eye)) s += line('M35.5 53.5l-3.4 -1.4M64.5 53.5l3.4 -1.4', INK, 1.6)
  if (brows && !(girl && ['good', 'okay', 'hungry'].includes(moodId))) s += line(`M35 ${brows[0]}L44 ${brows[1]}M65 ${brows[0]}L56 ${brows[1]}`, look.hair, 2.2)
  if (has('glasses')) s += '<g fill="none" stroke="#3A2430" stroke-width="1.8"><circle cx="40" cy="55" r="8.4"/><circle cx="60" cy="55" r="8.4"/><path d="M48.4 54q1.6 -1.4 3.2 0"/></g>'
  s += (typeof mouth === 'string' ? mouths[mouth] : parts(mouth)) + more
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${s}</svg>`
}
