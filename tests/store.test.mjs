import assert from 'node:assert/strict'
import { fakeSheet } from './fake-sheet.mjs'
import { createStore, latestOf } from '../src/store.js'

const sheet = fakeSheet()
const password = 'sahlab'
sheet.props.set('password', password)
sheet.setup()

function phone() {
  const kept = new Map()
  const p = { online: true, kept }
  const post = async (body) => {
    if (!p.online) throw new Error('no signal')
    const out = sheet.raw(body)
    if (out.error) throw new Error(out.error)
    return out
  }
  const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }
  p.open = () => { p.store = createStore({ post, storage, onChange() {} }) }
  p.sees = (who) => latestOf(p.store.state().entries, who)?.mood
  p.open()
  return p
}
const mhmd = phone()
const rimo = phone()
await assert.rejects(mhmd.store.connect('Mhmd', 'nope'), /password/)
assert.equal(mhmd.store.state().connected, false)
await mhmd.store.connect('Mhmd', password)
await rimo.store.connect('Rimo', password)

const entry = { id: 'phone-0001', mood: 'hungry', at: Date.now() - 5000 }
await rimo.store.save(entry)
await rimo.store.save({ ...entry, tag: 'food' })
await mhmd.store.sync()
assert.equal(mhmd.sees('Rimo'), 'hungry')
assert.equal(mhmd.store.state().entries[0].tag, 'food')

assert.ok(![...mhmd.kept.values()].join().includes(password), "the password isn't kept on the phone")

// airplane mode, and the app closed before the signal is back
mhmd.online = false
const at = Date.now() - 3000
await mhmd.store.save({ id: 'phone-0002', mood: 'sleepy', at })
assert.equal(mhmd.sees('Mhmd'), 'sleepy')
assert.equal(mhmd.store.state().status, 'offline')
mhmd.open()
assert.equal(mhmd.store.state().waiting, 1)
mhmd.online = true
await mhmd.store.sync()
await rimo.store.sync()
assert.equal(rimo.sees('Mhmd'), 'sleepy')
assert.equal(latestOf(rimo.store.state().entries, 'Mhmd').at, at, 'it keeps the time it was logged')

// undo, before the first save has even finished
rimo.store.save({ id: 'phone-0003', mood: 'annoyed', at: Date.now() })
await rimo.store.remove('phone-0003')
await mhmd.store.sync()
assert.equal(rimo.sees('Rimo'), 'hungry')
assert.equal(mhmd.sees('Rimo'), 'hungry')

// deleted on one phone, gone from the other
await rimo.store.remove('phone-0001')
await mhmd.store.sync()
assert.equal(mhmd.sees('Rimo'), undefined)

// an old mood stays the latest one, and still goes away when it's deleted
await rimo.store.save({ id: 'phone-0004', mood: 'low', at: Date.now() - 10 * 864e5 })
await mhmd.store.sync()
assert.equal(mhmd.sees('Rimo'), 'low')
await rimo.store.remove('phone-0004')
await mhmd.store.sync()
assert.equal(mhmd.sees('Rimo'), undefined)

// a changed password asks again without losing what's waiting
mhmd.online = false
await mhmd.store.save({ id: 'phone-0005', mood: 'good', at: Date.now() })
sheet.props.set('password', 'a new password')
mhmd.online = true
await mhmd.store.sync()
assert.equal(mhmd.store.state().connected, false)
await mhmd.store.connect('Mhmd', 'a new password')
await rimo.store.sync()
assert.equal(rimo.store.state().connected, false)
await rimo.store.connect('Rimo', 'a new password')
assert.equal(rimo.sees('Mhmd'), 'good')
console.log('phone checks passed')
