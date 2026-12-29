// The sheet script behind a web address, answering with a redirect like Google does. Used by tests/android.sh.
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { fakeSheet } from './fake-sheet.mjs'

const sheet = fakeSheet()
sheet.setup()
sheet.props.set('password', 'sahlab')
sheet.props.set('secret', 'the same after a restart')
const token = sheet.raw({ password: 'sahlab', who: 'Rimo', action: 'hello' }).token
sheet.raw({ token, action: 'push', ops: [{ t: 'add', entry: { id: 'rimo-0001', mood: 'hungry', tag: 'food', note: 'anything with cheese', at: Date.now() - 6e4 } }] })
const answers = new Map()
let slow = 0
createServer((req, res) => {
  if (req.url === '/slow') { slow = 4000; return res.end('ok') }
  if (req.url === '/rows') return res.end(JSON.stringify(sheet.rows()))
  if (req.method === 'GET') return res.end(answers.get(req.url) ?? 'no')
  let body = ''
  req.on('data', (d) => { body += d })
  req.on('end', () => {
    const at = '/echo/' + randomUUID()
    answers.set(at, JSON.stringify(sheet.raw(JSON.parse(body))))
    setTimeout(() => res.writeHead(302, { Location: at }).end(), slow)
  })
}).listen(8787)
