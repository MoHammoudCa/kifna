import assert from 'node:assert/strict'
import { fakeSheet } from './fake-sheet.mjs'

const s = fakeSheet()
const password = 'sahlab'
const hello = (who, typed = password) => s.raw({ password: typed, who, action: 'hello' })
assert.equal(s.raw({ password: '', who: 'Rimo', action: 'now' }).error, 'setup', 'no password yet: nothing opens')
s.props.set('password', 'short')
assert.equal(s.raw({ password: 'short', who: 'Rimo', action: 'now' }).error, 'setup', 'a short one is refused')
s.props.set('key:Rimo', 'old')
assert.match(s.setup(), /add the password/)
assert.equal(s.props.has('key:Rimo'), false, 'old keys are cleared')
s.props.set('password', password)
assert.match(s.setup(), /Ready/)

assert.equal(hello('Rimo', 'wrong').error, 'password')
assert.equal(hello('Someone').error, 'name')
const token = { Mhmd: hello('Mhmd').token, Rimo: hello('Rimo').token }
assert.match(token.Mhmd, /^[0-9a-f]{64}$/)
assert.notEqual(token.Mhmd, token.Rimo)
assert.equal(s.raw({ action: 'pull' }).error, 'signin')
assert.equal(s.raw({ token: '', action: 'pull' }).error, 'signin')
assert.equal(s.raw({ password, who: 'Rimo', action: 'pull' }).error, 'signin', 'the password is only good for signing in')

const at = Date.now() - 6e4
const add = (who, entry) => s.raw({ token: token[who], action: 'push', ops: [{ t: 'add', entry }] })
add('Rimo', { id: 'mood-0001', mood: 'hungry', at, who: 'Mhmd' })
add('Rimo', { id: 'mood-0001', mood: 'hungry', at, tag: 'food', note: '=1+1' })
assert.equal(s.rows().length, 1, 'the same mood sent twice is one row')
const { latest } = s.raw({ token: token.Mhmd, action: 'now' })
assert.deepEqual(latest.Rimo, { id: 'mood-0001', who: 'Rimo', mood: 'hungry', tag: 'food', note: '=1+1', at }, 'the phone decides who it is, not the entry')

assert.deepEqual(add('Mhmd', { id: 'mood-0001', mood: 'low', at }).refused, ['mood-0001'], "can't overwrite the other person's")
assert.deepEqual(s.raw({ token: token.Mhmd, action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] }).refused, ['mood-0001'], "can't delete it either")
assert.equal(s.rows().length, 1)

assert.equal(add('Mhmd', { id: 'mood-0002', mood: '<b>', at }).refused.length, 1)
add('Mhmd', { id: 'mood-0003', mood: 'good', at: Date.now() + 9e8, note: 'x'.repeat(500) })
const mine = s.raw({ token: token.Mhmd, action: 'now' }).latest.Mhmd
assert.ok(mine.at <= Date.now(), "a mood can't be from the future")
assert.equal(mine.note.length, 80)
assert.equal(s.raw({ token: token.Mhmd, action: 'pull', from: at - 1, to: at + 1 }).entries.length, 1)

s.raw({ token: token.Rimo, action: 'push', ops: [{ t: 'remove', id: 'mood-0001' }] })
assert.equal(s.raw({ token: token.Rimo, action: 'now' }).latest.Rimo, undefined)

// guessing: the 11th try of the hour is refused even if it's right, and signed-in phones carry on
for (let i = 0; i < 12; i++) hello('Rimo', 'guess' + i)
assert.equal(hello('Rimo').error, 'wait')
assert.ok(s.raw({ token: token.Rimo, action: 'now' }).ok)
s.props.set('wrong', JSON.stringify({ hour: 1, count: 10 }))
assert.ok(hello('Rimo').ok, 'open again the next hour')

s.props.set('password', 'mghli')
assert.equal(s.raw({ token: token.Rimo, action: 'now' }).error, 'setup', 'five is too short')
s.props.set('password', 'mghli!')
assert.equal(s.raw({ token: token.Rimo, action: 'now' }).error, 'signin', 'a new password signs every phone out')
console.log('script checks passed')
