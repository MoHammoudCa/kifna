/**
 * Kifna: the small script that lets the page and the widgets read and write this spreadsheet.
 *
 * Set-up, once:
 *   1. In the spreadsheet: Extensions > Apps Script. Replace what's there with this file, and save.
 *   2. Put your own two names in PEOPLE.
 *   3. Pick "setup" next to Run, and press Run. Allow it to use the spreadsheet.
 *   4. Project Settings (the gear) > Script Properties > Add script property.
 *      Property: password. Value: one password the two of you share, 6 characters or more. Save.
 *      Longer is safer. After 10 wrong tries, signing in is paused until the next hour.
 *   5. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   6. Copy the web app link into src/config.js and widget/kifna.js.
 *
 * Lost phone? Change the password in Script Properties. Both phones then ask for the new one.
 */
const PEOPLE = ['Mhmd', 'Rimo']

const SHORTEST = 6
const TRIES = 10   // wrong passwords allowed per hour

const TAB = 'Moods'
const HEAD = ['Id', 'Who', 'Mood', 'Tag', 'Note', 'At']

function setup() {
  tab_()
  // earlier versions had a key per person
  const props = PropertiesService.getScriptProperties()
  PEOPLE.forEach(function (name) { props.deleteProperty('key:' + name) })
  console.log(password_() ? 'Ready. The password is set.' : 'Now add the password: Project Settings > Script Properties, ' + SHORTEST + ' characters or more.')
}

function password_() {
  const set = String(PropertiesService.getScriptProperties().getProperty('password') || '').trim()
  return set.length >= SHORTEST ? set : ''
}

// What a signed-in phone keeps instead of the password. It's long, so it can't be guessed,
// each person has their own, and changing the password makes all of them stop working.
function token_(who, password) {
  const props = PropertiesService.getScriptProperties()
  let secret = props.getProperty('secret')
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid()
    props.setProperty('secret', secret)
  }
  return Utilities.computeHmacSha256Signature(who + '\n' + password, secret).map(function (b) {
    return ('0' + ((b + 256) % 256).toString(16)).slice(-2)
  }).join('')
}

// The only place the password is checked. Wrong tries are counted for everyone together.
function signIn_(req, password) {
  const lock = LockService.getScriptLock()
  lock.waitLock(25000)
  try {
    const props = PropertiesService.getScriptProperties()
    const hour = Math.floor(Date.now() / 36e5)
    const seen = JSON.parse(props.getProperty('wrong') || '{}')
    const wrong = seen.hour === hour ? seen.count : 0
    if (wrong >= TRIES) return { error: 'wait' }
    if (String(req.password || '').trim() !== password) {
      props.setProperty('wrong', JSON.stringify({ hour: hour, count: wrong + 1 }))
      return { error: 'password' }
    }
    if (PEOPLE.indexOf(req.who) < 0) return { error: 'name' }
    return { ok: true, who: req.who, token: token_(req.who, password) }
  } finally {
    lock.releaseLock()
  }
}

function doGet() {
  return ContentService.createTextOutput('Kifna is connected to this spreadsheet. Open the page to use it.')
}

function doPost(e) {
  let out
  try {
    const req = JSON.parse(e.postData.contents)
    const password = password_()
    const who = password && req.token && PEOPLE.filter(function (name) { return token_(name, password) === req.token })[0]
    if (!password) out = { error: 'setup' }
    else if (req.action === 'hello') out = signIn_(req, password)
    else if (!who) out = { error: 'signin' }
    else if (req.action === 'now') out = { ok: true, who: who, latest: latest_(rows_()) }
    else if (req.action === 'pull') out = pull_(who, req)
    else if (req.action === 'push') out = push_(who, req.ops || [])
    else out = { error: 'unknown action' }
  } catch (err) {
    console.error(err)
    out = { error: 'failed' }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON)
}

function tab_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sh = ss.getSheetByName(TAB)
  if (!sh) {
    sh = ss.insertSheet(TAB)
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold')
    // plain text, so Sheets leaves ids, notes and times as they were sent
    sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).setNumberFormat('@')
    sh.setFrozenRows(1)
  }
  return sh
}

function rows_() {
  const sh = tab_()
  const last = sh.getLastRow()
  if (last < 2) return []
  return sh.getRange(2, 1, last - 1, HEAD.length).getValues().map(function (r, i) {
    const at = r[5] instanceof Date ? r[5].getTime() : Date.parse(r[5])
    return { line: i + 2, id: String(r[0]), who: String(r[1]), mood: String(r[2]), tag: String(r[3]), note: String(r[4]), at: at }
  }).filter(function (o) { return o.id && o.at })
}

function send_(o) {
  return { id: o.id, who: o.who, mood: o.mood, tag: o.tag, note: o.note, at: o.at }
}

function latest_(rows) {
  const out = {}
  rows.forEach(function (o) {
    if (PEOPLE.indexOf(o.who) >= 0 && (!out[o.who] || o.at >= out[o.who].at)) out[o.who] = send_(o)
  })
  return out
}

// the moods between two times, plus the latest of each person
function pull_(who, req) {
  const rows = rows_()
  const from = Number(req.from) || 0
  const to = Number(req.to) || Infinity
  return {
    ok: true,
    who: who,
    latest: latest_(rows),
    entries: rows.filter(function (o) { return o.at >= from && o.at < to }).map(send_),
  }
}

// a leading = would be read as a formula; the ' in front makes it text and doesn't show
function text_(v, max) {
  const s = String(v == null ? '' : v).slice(0, max)
  return /^[=+\-@']/.test(s) ? "'" + s : s
}

// Saves and deletes. Sending the same one twice changes nothing, and a phone can only touch the moods of the person it's set to.
function push_(who, ops) {
  const lock = LockService.getScriptLock()
  lock.waitLock(25000)
  try {
    const sh = tab_()
    const refused = []
    ops.slice(0, 200).forEach(function (op) {
      const e = op.t === 'add' ? op.entry || {} : { id: op.id }
      const id = String(e.id || '')
      if (!/^[\w-]{8,60}$/.test(id)) return refused.push(id)
      const old = rows_().filter(function (o) { return o.id === id })[0]
      if (old && old.who !== who) return refused.push(id)
      if (op.t === 'remove') {
        if (old) sh.deleteRow(old.line)
        return
      }
      const at = Math.min(Number(e.at), Date.now())
      if (op.t !== 'add' || !at || !/^[a-z]{2,20}$/.test(e.mood || '')) return refused.push(id)
      const row = [text_(id, 60), who, e.mood, text_(e.tag, 20), text_(e.note, 80), new Date(at).toISOString()]
      sh.getRange(old ? old.line : sh.getLastRow() + 1, 1, 1, HEAD.length).setValues([row])
    })
    SpreadsheetApp.flush()
    return { ok: true, who: who, refused: refused }
  } finally {
    lock.releaseLock()
  }
}
