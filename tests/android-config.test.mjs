// the Android app carries a copy of src/config.js; `npm run faces` makes it
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { moods, pageUrl, people, sheetUrl, tags } from '../src/config.js'

const main = new URL('../android/app/src/main/', import.meta.url)
const copy = JSON.parse(readFileSync(new URL('assets/kifna.json', main)))
assert.deepEqual(copy, { sheetUrl, pageUrl, moods, tags, people: people.map(({ name, id }) => ({ name, id })) }, 'run npm run faces')
for (const p of people) for (const m of moods) assert.ok(existsSync(new URL(`res/drawable-nodpi/${p.id}_${m.id}.png`, main)))
console.log('android copy is up to date')
