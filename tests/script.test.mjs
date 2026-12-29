import assert from 'node:assert/strict'
import { fakeSheet } from './fake-sheet.mjs'

const s = fakeSheet()
assert.equal(s.raw({ key: '', action: 'now' }).error, 'key', 'no keys yet: nothing opens')
const keys = s.setup()
assert.match(keys.Mhmd, /^[a-z2-9]{4}(-[a-z2-9]{4}){4}$/)
assert.notEqual(keys.Mhmd, keys.Rimo)
assert.deepEqual(s.setup(), keys, 'running setup again keeps the keys')

assert.equal(s.raw({ key: 'wrong', action: 'now' }).error, 'key')
assert.equal(s.raw({ action: 'pull' }).error, 'key')
assert.equal(s.raw({ key: keys.Rimo.toUpperCase().replaceAll('-', ' '), action: 'hello' }).who, 'Rimo')

const at = Date.now() - 6e4
const add = (key, entry) => s.raw({ key, action: 'push', ops: [{ t: 'add', entry }] })
add(keys.Rimo, { id: 'mood-0001', mood: 'hungry', at, who: 'Mhmd' })
add(keys.Rimo, { id: 'mood-0001', mood: 'hungry', at, tag: 'food', note: '=1+1' })
assert.equal(s.rows().length, 1, 'the same mood sent twice is one row')
const { latest } = s.raw({ key: keys.Mhmd, action: 'now' })
assert.deepEqual(latest.Rimo, { id: 'mood-0001', who: 'Rimo', mood: 'hungry', tag: 'food', note: '=1+1', at }, 'the key decides who it is')

assert.deepEqual(add(keys.Mhmd, { id: 'mood-0001', mood: 'low', at }).refused, ['mood-0001'], "can't overwrite the other person's")
assert.deepEqual(s.raw({ key: keys.Mhmd, action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] }).refused, ['mood-0001'], "can't delete it either")
assert.equal(s.rows().length, 1)

assert.equal(add(keys.Mhmd, { id: 'mood-0002', mood: '<b>', at }).refused.length, 1)
add(keys.Mhmd, { id: 'mood-0003', mood: 'good', at: Date.now() + 9e8, note: 'x'.repeat(500) })
const mine = s.raw({ key: keys.Mhmd, action: 'now' }).latest.Mhmd
assert.ok(mine.at <= Date.now(), "a mood can't be from the future")
assert.equal(mine.note.length, 80)
assert.equal(s.raw({ key: keys.Mhmd, action: 'pull', from: at - 1, to: at + 1 }).entries.length, 1)

s.raw({ key: keys.Rimo, action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] })
assert.equal(s.raw({ key: keys.Rimo, action: 'now' }).latest.Rimo, undefined)

s.props.delete('key:Rimo')
const after = s.setup()
assert.equal(after.Mhmd, keys.Mhmd)
assert.equal(s.raw({ key: keys.Rimo, action: 'now' }).error, 'key', "a replaced key doesn't open anything")
console.log('script checks passed')
