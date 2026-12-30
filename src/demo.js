// ?demo: made-up moods that stay in memory. Nothing is sent and nothing is kept.
import { people, moods, tags } from './config.js'

export function demoPost() {
  const me = people[0].name
  const other = people[1].name
  const now = Date.now()
  let n = 0
  const make = (who, mood, minutes, tag = '', note = '') => ({ id: 'demo-mood-' + n++, who, mood, tag, note, at: now - minutes * 6e4 })
  const usual = ['good', 'sleepy', 'hungry', 'missing']
  let rows = []
  for (let d = 34; d > 0; d--) {
    if (d % 7 !== 3) rows.push(make(me, d % 2 ? usual[(d >> 1) % 4] : moods[(d * 5) % moods.length].id, d * 1440 + 60))
    if (d % 9 !== 4) rows.push(make(other, moods[(d * 7 + 2) % moods.length].id, d * 1440 + 90, d % 6 ? '' : tags[d % 5].id))
  }
  rows.push(make(me, 'sleepy', 190), make(other, 'hungry', 24, 'food', 'anything with cheese'))
  return async (body) => {
    if (body.action === 'push') for (const op of body.ops) rows = op.t === 'add' ? [...rows.filter((r) => r.id !== op.entry.id), op.entry] : rows.filter((r) => r.id !== op.id)
    const latest = {}
    for (const r of [...rows].sort((a, b) => a.at - b.at)) latest[r.who] = r
    return { ok: true, who: me, latest, refused: [], entries: rows.filter((r) => r.at >= (body.from || 0) && r.at < (body.to || Infinity)) }
  }
}
