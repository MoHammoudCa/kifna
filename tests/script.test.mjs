import assert from 'node:assert/strict'
import { fakeSheet } from './fake-sheet.mjs'

const s = fakeSheet()
const password = 'ka3ke w zaatar'
assert.equal(s.raw({ password: '', who: 'Rimo', action: 'now' }).error, 'setup', 'no password yet: nothing opens')
s.props.set('password', 'short')
assert.equal(s.raw({ password: 'short', who: 'Rimo', action: 'now' }).error, 'setup', 'a short one is refused')
s.props.set('key:Rimo', 'old')
assert.match(s.setup(), /add the password/)
assert.equal(s.props.has('key:Rimo'), false, 'old keys are cleared')
s.props.set('password', password)
assert.match(s.setup(), /Ready/)

assert.equal(s.raw({ password: 'wrong password!', who: 'Rimo', action: 'now' }).error, 'password')
assert.equal(s.raw({ who: 'Rimo', action: 'pull' }).error, 'password')
assert.equal(s.raw({ password, who: 'Someone', action: 'pull' }).error, 'name')
assert.equal(s.raw({ password, action: 'pull' }).error, 'name')
assert.equal(s.raw({ password, who: 'Rimo', action: 'hello' }).who, 'Rimo')

const at = Date.now() - 6e4
const add = (who, entry) => s.raw({ password, who, action: 'push', ops: [{ t: 'add', entry }] })
add('Rimo', { id: 'mood-0001', mood: 'hungry', at, who: 'Mhmd' })
add('Rimo', { id: 'mood-0001', mood: 'hungry', at, tag: 'food', note: '=1+1' })
assert.equal(s.rows().length, 1, 'the same mood sent twice is one row')
const { latest } = s.raw({ password, who: 'Mhmd', action: 'now' })
assert.deepEqual(latest.Rimo, { id: 'mood-0001', who: 'Rimo', mood: 'hungry', tag: 'food', note: '=1+1', at }, 'the phone decides who it is, not the entry')

assert.deepEqual(add('Mhmd', { id: 'mood-0001', mood: 'low', at }).refused, ['mood-0001'], "can't overwrite the other person's")
assert.deepEqual(s.raw({ password, who: 'Mhmd', action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] }).refused, ['mood-0001'], "can't delete it either")
assert.equal(s.rows().length, 1)

assert.equal(add('Mhmd', { id: 'mood-0002', mood: '<b>', at }).refused.length, 1)
add('Mhmd', { id: 'mood-0003', mood: 'good', at: Date.now() + 9e8, note: 'x'.repeat(500) })
const mine = s.raw({ password, who: 'Mhmd', action: 'now' }).latest.Mhmd
assert.ok(mine.at <= Date.now(), "a mood can't be from the future")
assert.equal(mine.note.length, 80)
assert.equal(s.raw({ password, who: 'Mhmd', action: 'pull', from: at - 1, to: at + 1 }).entries.length, 1)

s.raw({ password, who: 'Rimo', action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] })
assert.equal(s.raw({ password, who: 'Rimo', action: 'now' }).latest.Rimo, undefined)

s.props.set('password', 'a new password')
assert.equal(s.raw({ password, who: 'Rimo', action: 'now' }).error, 'password', "the old one doesn't open anything")
console.log('script checks passed')
