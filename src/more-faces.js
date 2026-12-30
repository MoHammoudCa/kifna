// The moods added on 2026-12-30, as plain data, so the page, the iPhone widget and the Android one draw the same thing.
// ['l', path, color, width] a line, ['s', path, color] a shape, ['o', x, y, rx, color, ry] an oval. Square of 100, absolute paths.
const INK = '#3A2430'
const l = (d, color = INK, width = 2.4) => ['l', d, color, width]
const s = (d, color) => ['s', d, color]
const o = (x, y, rx, color, ry = rx) => ['o', x, y, rx, color, ry]
const both = (draw) => [...draw(40, -1), ...draw(60, 1)]
const drop = (x, y) => s(`M${x} ${y}Q${x - 6} ${y + 9} ${x} ${y + 11}Q${x + 6} ${y + 9} ${x} ${y}Z`, '#4FA3DC')
const flake = (x, y, r) => l(`M${x - r} ${y}L${x + r} ${y}M${x - r / 2} ${y - r * 0.87}L${x + r / 2} ${y + r * 0.87}M${x + r / 2} ${y - r * 0.87}L${x - r / 2} ${y + r * 0.87}`, '#3D8FC0', 1.8)
const cross = (x, y) => l(`M${x - 6} ${y - 2}Q${x - 2} ${y - 2} ${x - 2} ${y - 6}M${x + 2} ${y - 6}Q${x + 2} ${y - 2} ${x + 6} ${y - 2}M${x + 6} ${y + 2}Q${x + 2} ${y + 2} ${x + 2} ${y + 6}M${x - 2} ${y + 6}Q${x - 2} ${y + 2} ${x - 6} ${y + 2}`, '#C4261D', 2.4)

const tight = both((x, side) => [l(side < 0 ? `M${x - 4} 51L${x + 3} 55L${x - 4} 59` : `M${x + 4} 51L${x - 3} 55L${x + 4} 59`)])
const teeth = [s('M41 65L59 65Q61 65 61 69Q61 73 59 73L41 73Q39 73 39 69Q39 65 41 65Z', '#FFFFFF'), l('M41 65L59 65Q61 65 61 69Q61 73 59 73L41 73Q39 73 39 69Q39 65 41 65Z', INK, 1.8), l('M39.5 69L60.5 69M45 65L45 73M50 65L50 73M55 65L55 73', INK, 1.2)]

// eyes and mouth: a name from faces.js, or parts of their own. brows: outer and inner height.
export const more = {
  excited: { eyes: 'happy', mouth: 'grin', brows: [44, 43], extra: [l('M10 38L14 32', '#E8436A', 3), l('M20 20L25 24', '#3E8A83', 3), l('M34 9L36 14', '#4C5FA8', 3), l('M64 13L67 8', '#E8436A', 3), l('M84 22L88 17', '#4C5FA8', 3), l('M88 40L93 41', '#D9542B', 3), o(12, 52, 2.2, '#4C5FA8'), o(90, 55, 2.2, '#3E8A83')] },
  proud: { eyes: [s('M29 49L49 49Q49 61 39.5 61Q30 61 29 49Z', '#22161C'), s('M51 49L71 49Q70 61 60.5 61Q51 61 51 49Z', '#22161C'), l('M24 50L76 50', '#22161C', 2.6), l('M33 52L36 57M55 52L58 57', '#8E7F88', 1.8)], mouth: [l('M42 69Q52 73 59 65')], lashes: false, extra: [] },
  motivated: { eyes: 'dot', mouth: [l('M42 66Q51 73 59 65')], brows: [44, 48], extra: [s('M82 6Q94 17 92 27Q90 37 81 37Q71 37 70 28Q70 21 76 17Q77 22 80 22Q84 15 82 6Z', '#F2701D'), s('M81 23Q87 28 85 32Q83 35 80 34.5Q76 34 76 30Q77 27 79 27Q81 26 81 23Z', '#FFD34D')] },
  energetic: { eyes: 'big', mouth: 'grin', brows: [43, 42], extra: [s('M88 6L71 25L80 26L74 42L93 21L83 20Z', '#FFFFFF'), s('M87 9L74 24L82 25L77 37L90 22L81.5 21Z', '#F29A00')] },
  silly: { eyes: [o(40, 55, 5, INK), o(41.6, 53, 1.8, '#FFFFFF'), l('M56 56Q60 50 64 56')], mouth: [l('M39 64Q50 72 61 64'), s('M46 67.5L57 67.2Q59 79 51.5 80Q45 79 46 67.5Z', '#F0707F'), l('M51.5 68L51.7 74', '#C94B60', 1.4)], brows: [43, 45], extra: [] },
  overwhelmed: { eyes: both((x) => [l(`M${x} 55Q${x + 2} 52 ${x + 3} 55Q${x + 3} 59 ${x - 1} 59Q${x - 5} 58 ${x - 5} 54Q${x - 4} 49 ${x + 1} 49Q${x + 6} 50 ${x + 6} 54`, INK, 1.8)]), mouth: 'wavy', extra: [l('M30 13Q24 5 34 6Q38 -1 44 6Q52 0 54 7Q64 3 62 11Q68 17 58 16Q50 20 46 15Q36 19 38 11Q46 8 50 12', '#6B51A8', 2.2)] },
  nervous: { eyes: 'wide', mouth: teeth, brows: [48, 44], extra: [drop(81, 30), drop(18, 38)] },
  irritable: { eyes: both((x) => [l(`M${x - 5} 55L${x + 5} 55`, INK, 2.8), o(x, 57, 2.4, INK, 2)]), mouth: [l('M43 70L47 68L51 70.5L55 68L58 70')], brows: [47, 51], extra: [l('M33 13L39 7L44 13L50 6L56 13L61 7L67 13', '#D9542B', 2.8)] },
  angry: { eyes: 'dot', mouth: [s('M39 75Q50 60 61 75Q50 71 39 75Z', '#8E1B2C')], brows: [43, 51], cheek: '#E4483C', extra: [cross(83, 23), l('M10 47Q4 43 8 38M90 47Q96 43 92 38', '#C4261D', 2.8)] },
  disappointed: { eyes: both((x) => [l(`M${x - 5} 55Q${x} 59 ${x + 5} 55`), o(x, 58, 2.2, INK, 1.6)]), mouth: 'frown', brows: [49, 45], extra: [o(68, 78, 3, '#FFFFFF'), o(74, 80, 4.2, '#FFFFFF'), o(81, 78, 4.6, '#FFFFFF')] },
  lonely: { eyes: 'big', mouth: [l('M46 71Q50 68.5 54 71')], brows: [48, 44], extra: [l('M79 95Q80 78 88 74Q94 72 94 79', '#4B8B4F', 2.6), l('M80 86Q74 83 72 87', '#4B8B4F', 2.6), o(91, 83, 3, '#D9476F'), o(97, 83, 3, '#D9476F'), o(94, 86.5, 3, '#C23A60')] },
  drained: { eyes: 'half', mouth: [l('M44 71L56 69')], extra: [s('M66 79L90 79Q92 79 92 81L92 91Q92 93 90 93L66 93Q64 93 64 91L64 81Q64 79 66 79Z', '#FFFFFF'), l('M66 79L90 79Q92 79 92 81L92 91Q92 93 90 93L66 93Q64 93 64 91L64 81Q64 79 66 79Z', INK, 2.2), l('M95 84L95 88', INK, 3), s('M67 82L72 82L72 90L67 90Z', '#D8352B')] },
  headache: { eyes: tight, mouth: 'wavy', extra: [l('M34 30L58 40', '#C9A17E', 10), l('M34 30L58 40', '#F3DFC6', 8), l('M43 33.8L49 36.3', '#D9B48F', 4), l('M80 14L84 6M88 20L95 15M90 29L97 30', '#D9542B', 2.8)] },
  cold: { eyes: tight, mouth: teeth, cheek: '#8FC3E8', extra: [flake(14, 32, 6), flake(85, 20, 7), flake(91, 45, 4.5), l('M29 81Q50 91 71 81', '#D9476F', 8), l('M66 85L68 95', '#D9476F', 7)] },
  missing: { eyes: both((x) => [o(x, 55, 5.6, INK), o(x + 1.8, 52.8, 2, '#FFFFFF'), o(x - 1.8, 57.5, 1.1, '#FFFFFF'), l(`M${x - 4.5} 60.5Q${x} 63.5 ${x + 4.5} 60.5`, '#5FB2E6', 2.4)]), mouth: [l('M45 70Q50 73.5 55 70')], brows: [48, 44], extra: [s('M83 28C72 20 77 12 83 17C89 12 94 20 83 28Z', '#E8436A'), o(75, 34, 1.8, '#E8436A'), o(71, 39, 1.2, '#E8436A')] },
  jealous: { eyes: 'aside', mouth: 'frown', brows: [46, 49], extra: [s('M83 26C72 18 77 10 83 15C89 10 94 18 83 26Z', '#4B9A4A'), l('M83 15L80.5 18.5L85 20.5L82.5 25', '#BFE0B0', 1.8)] },
  clingy: { eyes: 'happy', mouth: 'smile', brows: [47, 44], extra: [o(71, 75, 4.5, '#8A5A3A'), o(87, 75, 4.5, '#8A5A3A'), o(79, 84, 11, '#A9714A', 10), o(79, 88, 4.8, '#E8C9A6', 3.8), o(75, 82, 1.4, INK), o(83, 82, 1.4, INK), o(79, 86.5, 1.6, INK, 1.2)] },
  busy: { eyes: 'dot', mouth: 'flat', brows: [45, 47], extra: [o(80, 82, 12, INK), o(80, 82, 9.8, '#FFFFFF'), l('M80 82L80 75.5M80 82L85 84', INK, 2.2)] },
}
