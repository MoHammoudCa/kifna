/**
 * Kifna: the small script that lets the page and the widgets read and write this spreadsheet.
 *
 * Set-up, once:
 *   1. In the spreadsheet: Extensions > Apps Script. Replace what's there with this file, and save.
 *   2. Put your own two names in PEOPLE.
 *   3. Pick "setup" next to Run, and press Run. Allow it to use the spreadsheet.
 *      The log at the bottom shows one key per person. Each person types their own key on their phone.
 *   4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   5. Copy the web app link into src/config.js and widget/kifna.js.
 *
 * Lost phone? Project Settings > Script Properties: delete that person's key, then run "setup" again.
 * The old key stops working and the other person's stays the same.
 */
const PEOPLE = ['Mhmd', 'Rimo']

const TAB = 'Moods'
const HEAD = ['Id', 'Who', 'Mood', 'Tag', 'Note', 'At']

function setup() {
  tab_()
  const props = PropertiesService.getScriptProperties()
  PEOPLE.forEach(function (name) {
    let key = props.getProperty('key:' + name)
    if (!key) {
      key = newKey_()
      props.setProperty('key:' + name, key)
    }
    console.log(name + ': ' + key)
  })
}

// 20 letters and digits, without the ones that are easy to mix up
function newKey_() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789x'
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid())
  const text = bytes.slice(0, 20).map(function (b) { return letters[(b + 256) % 32] }).join('')
  return text.match(/.{4}/g).join('-')
}

function clean_(key) {
  return String(key || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function whose_(key) {
  const typed = clean_(key)
  const props = PropertiesService.getScriptProperties()
  return typed && PEOPLE.filter(function (name) { return clean_(props.getProperty('key:' + name)) === typed })[0]
}

function doGet() {
  return ContentService.createTextOutput('Kifna is connected to this spreadsheet. Open the page to use it.')
}

function doPost(e) {
  let out
  try {
    const req = JSON.parse(e.postData.contents)
    const who = whose_(req.key)
    if (!who) out = { error: 'key' }
    else if (req.action === 'hello') out = { ok: true, who: who }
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

// Saves and deletes. Sending the same one twice changes nothing, and nobody can touch the other person's.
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
