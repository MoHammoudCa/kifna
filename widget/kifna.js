// Kifna: both moods on an iPhone home screen. Runs in the free Scriptable app.
//
// 1. In Scriptable, tap + and paste this whole file. Name it Kifna.
// 2. Run it once. It asks for your key and keeps it in the iPhone's Keychain.
// 3. Hold the home screen, add a Scriptable widget (small or medium), then hold the widget,
//    tap Edit Widget and pick Kifna as the script.
//
// Tapping the widget opens the page. To type a new key, run this script inside Scriptable.

const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxwmyhTxrioW0e2YJ08vp7XFGULgs66FRea3DFOb5IvRQDDaRYedb7VbUeYwWYVnW2OXg/exec'
const PAGE = 'https://mohammoudca.github.io/kifna/'
const PEOPLE = { Mhmd: 'mhmd', Rimo: 'rimo' }
const MOODS = {
  great: ['Great', '#FFE08A'], good: ['Good', '#CDEBC5'], okay: ['Okay', '#E3E0DA'], loved: ['Loved', '#FFC9D6'],
  hungry: ['Hungry', '#FFD3A3'], sleepy: ['Sleepy', '#CBD5F7'], tired: ['Tired', '#D9D0E8'], bored: ['Bored', '#C9E4E1'],
  stressed: ['Stressed', '#FFCDB0'], annoyed: ['Annoyed', '#F7B5AE'], low: ['Low', '#BFDDF0'], sick: ['Sick', '#CFE6B8'],
}
const TAGS = { call: '📞 Call me', hug: '🤗 Need a hug', quiet: '🤫 Need quiet', out: "🚗 Let's go out", food: '🍟 Bring food' }

const KEY = 'kifna.key'
const INK = new Color('#3A2430')
const HUSH = new Color('#F3EEF1')
const files = FileManager.local()
const folder = files.joinPath(files.documentsDirectory(), 'kifna')
if (!files.fileExists(folder)) files.createDirectory(folder, true)
const saved = files.joinPath(folder, 'now.json')

async function ask(key) {
  const req = new Request(SHEET_URL)
  req.method = 'POST'
  req.headers = { 'Content-Type': 'text/plain;charset=utf-8' }
  req.body = JSON.stringify({ key, action: 'now' })
  req.timeoutInterval = 20
  const out = await req.loadJSON()
  if (out.error) throw new Error(out.error)
  return out
}

// the last answer is kept for when there's no signal; the times on it are the real ones
async function load() {
  if (!Keychain.contains(KEY)) return { problem: 'Open Kifna in Scriptable to type your key' }
  try {
    const now = await ask(Keychain.get(KEY))
    files.writeString(saved, JSON.stringify(now))
    return now
  } catch (err) {
    if (err.message === 'key') return { problem: 'Your key was changed. Open Kifna in Scriptable' }
    return files.fileExists(saved) ? JSON.parse(files.readString(saved)) : { problem: 'No connection yet' }
  }
}

async function face(name, mood) {
  const file = `${PEOPLE[name]}-${mood}.png`
  const path = files.joinPath(folder, file)
  if (!files.fileExists(path)) {
    try {
      const req = new Request(PAGE + 'faces/' + file)
      const image = await req.loadImage()
      files.writeImage(path, image)
    } catch (err) { return null }
  }
  return files.readImage(path)
}

const isOld = (at) => Date.now() - at > 12 * 36e5

// a clock time stays true even when iOS is slow to refresh, "5 min ago" wouldn't
function when(at) {
  const d = new Date(at)
  const f = new DateFormatter()
  if (d.toDateString() === new Date().toDateString()) {
    f.useNoDateStyle()
    f.useShortTimeStyle()
  } else f.dateFormat = 'EEE d MMM'
  return f.string(d)
}

function label(parent, text, size, bold) {
  const t = parent.addText(text)
  t.font = bold ? Font.boldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size)
  t.textColor = INK
  t.lineLimit = 1
  t.minimumScaleFactor = 0.7
  return t
}

async function picture(parent, name, entry, size) {
  const image = await face(name, entry ? entry.mood : 'okay')
  if (!image) return
  const pic = parent.addImage(image)
  pic.imageSize = new Size(size, size)
  if (!entry || isOld(entry.at)) pic.imageOpacity = 0.45
}

const wordOf = (entry) => (entry ? (MOODS[entry.mood] || ['Okay'])[0] : 'Nothing yet')

async function draw(now, family) {
  const w = new ListWidget()
  w.url = PAGE
  w.refreshAfterDate = new Date(Date.now() + 15 * 6e4)
  w.backgroundColor = HUSH
  if (now.problem) {
    const t = label(w, now.problem, 14, false)
    t.lineLimit = 4
    return w
  }

  const other = Object.keys(PEOPLE).find((n) => n !== now.who)
  const theirs = now.latest[other]
  const mine = now.latest[now.who]
  if (theirs && !isOld(theirs.at) && MOODS[theirs.mood]) w.backgroundColor = new Color(MOODS[theirs.mood][1])
  w.setPadding(12, 14, 12, 14)

  if (family === 'medium') {
    const row = w.addStack()
    row.centerAlignContent()
    await picture(row, other, theirs, 112)
    row.addSpacer(12)
    const words = row.addStack()
    words.layoutVertically()
    label(words, other, 14, false)
    label(words, wordOf(theirs), 26, true)
    if (theirs) label(words, when(theirs.at), 13, false)
    if (theirs && !isOld(theirs.at) && (theirs.note || TAGS[theirs.tag])) {
      words.addSpacer(4)
      if (TAGS[theirs.tag]) label(words, TAGS[theirs.tag], 13, true)
      if (theirs.note) label(words, theirs.note, 13, false)
    }
    row.addSpacer()
    const me = row.addStack()
    me.layoutVertically()
    me.centerAlignContent()
    await picture(me, now.who, mine, 44)
    label(me, 'You', 12, false)
    return w
  }

  const top = w.addStack()
  top.topAlignContent()
  await picture(top, other, theirs, 76)
  top.addSpacer()
  await picture(top, now.who, mine, 32)
  w.addSpacer(6)
  label(w, wordOf(theirs), 20, true)
  const tag = theirs && !isOld(theirs.at) && TAGS[theirs.tag]
  label(w, tag || (theirs ? `${other}, ${when(theirs.at)}` : other), 12, false)
  return w
}

async function typeKey() {
  const box = new Alert()
  box.title = 'Your Kifna key'
  box.message = Keychain.contains(KEY) ? 'This phone already has a key. Type a new one only if it was changed.' : 'Type your own key. It stays in this iPhone.'
  box.addTextField('xxxx-xxxx-xxxx-xxxx-xxxx')
  box.addAction('Save')
  box.addCancelAction(Keychain.contains(KEY) ? 'Keep the old one' : 'Cancel')
  if ((await box.presentAlert()) !== 0) return
  const typed = box.textFieldValue(0).trim()
  const answer = new Alert()
  try {
    const now = await ask(typed)
    Keychain.set(KEY, typed)
    answer.title = `Connected as ${now.who}`
  } catch (err) {
    answer.title = err.message === 'key' ? "That key isn't right" : "Couldn't reach the sheet"
    answer.message = 'Nothing was changed. Run the script again to retry.'
  }
  answer.addAction('OK')
  await answer.presentAlert()
}

if (config.runsInApp) await typeKey()
const widget = await draw(await load(), config.widgetFamily || 'medium')
if (config.runsInApp) await widget.presentMedium()
Script.setWidget(widget)
Script.complete()
