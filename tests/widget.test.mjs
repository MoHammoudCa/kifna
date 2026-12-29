// Runs widget/kifna.js with stand-ins for Scriptable, and reads back what it wrote.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { moods, people, tags } from '../src/config.js'

const code = readFileSync(new URL('../widget/kifna.js', import.meta.url), 'utf8')
const Async = Object.getPrototypeOf(async () => {}).constructor

async function run({ answer, key = 'k', family = 'small', disk = new Map() }) {
  const words = [], pictures = []
  const stack = () => ({
    addText: (t) => { words.push(t); return {} }, addImage: (i) => { const p = { i }; pictures.push(p); return p },
    addStack: stack, addSpacer() {}, setPadding() {}, centerAlignContent() {}, topAlignContent() {}, layoutVertically() {},
  })
  let shown
  const world = {
    Color: class { constructor(c) { this.c = c } }, Size: class {}, Font: { boldRoundedSystemFont() {}, mediumRoundedSystemFont() {} },
    ListWidget: class { constructor() { Object.assign(this, stack()) } }, Alert: class {},
    DateFormatter: class { useNoDateStyle() {} useShortTimeStyle() {} string(d) { return this.dateFormat ? 'a day' : 'a time' } },
    FileManager: { local: () => ({ joinPath: (a, b) => a + '/' + b, documentsDirectory: () => '', fileExists: (p) => disk.has(p), createDirectory: (p) => disk.set(p, 1), writeString: (p, t) => disk.set(p, t), readString: (p) => disk.get(p), writeImage: (p, i) => disk.set(p, i), readImage: (p) => disk.get(p) }) },
    Keychain: { contains: () => !!key, get: () => key },
    Request: class {
      constructor(url) { this.url = url }
      async loadJSON() { if (!answer) throw new Error('offline'); return answer }
      async loadImage() { const f = this.url.split('/kifna/')[1]; assert.ok(existsSync(new URL('../public/' + f, import.meta.url)), f); return f }
    },
    config: { runsInApp: false, widgetFamily: family }, Script: { setWidget: (w) => { shown = w }, complete() {} },
  }
  await new Async(...Object.keys(world), code)(...Object.values(world))
  return { words, pictures, shown, disk }
}

const now = Date.now()
const answer = { ok: true, who: 'Rimo', latest: { Mhmd: { who: 'Mhmd', mood: 'sleepy', tag: 'call', note: 'long day', at: now }, Rimo: { who: 'Rimo', mood: 'good', tag: '', note: '', at: now - 864e5 } } }
const small = await run({ answer })
assert.deepEqual(small.words, ['Sleepy', '📞 Call me'])
assert.equal(small.pictures[0].i, 'faces/mhmd-sleepy.png')
assert.equal(small.pictures[1].imageOpacity, 0.45, "yesterday's mood is faded")
assert.equal(small.shown.backgroundColor.c, '#CBD5F7')
assert.ok((await run({ answer, family: 'medium' })).words.includes('long day'))
assert.deepEqual((await run({ answer: null, disk: small.disk })).words, small.words, 'no signal: the last moods stay')
assert.match((await run({ answer: null })).words[0], /No connection/)
assert.match((await run({ answer: { error: 'password' } })).words[0], /password was changed/)
assert.match((await run({ answer, key: null })).words[0], /sign in/)
assert.deepEqual((await run({ answer: { ok: true, who: 'Mhmd', latest: {} } })).words, ['Nothing yet', 'Rimo'])

// the widget keeps its own copy of the lists, so they have to match the page's
for (const m of moods) assert.ok(code.includes(`${m.id}: ['${m.word}', '${m.tint}']`), m.id)
for (const t of tags) assert.ok(code.includes(`${t.id}: `), t.id)
for (const p of people) assert.ok(code.includes(`${p.name}: '${p.id}'`), p.name)
console.log('widget checks passed')
