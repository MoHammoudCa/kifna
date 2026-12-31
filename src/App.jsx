import { useEffect, useRef, useState } from 'react'
import { moods, people, pickerUrl, sheetUrl, tags } from './config.js'
import { storage } from './keep.js'
import { createStore, DAY, latestOf, talkTo } from './store.js'
import { demoPost } from './demo.js'
import { ago, clock, isOld } from './when.js'

const demo = new URLSearchParams(location.search).has('demo')
const moodOf = (id) => moods.find((m) => m.id === id) || moods.find((m) => m.id === 'okay')
const tagOf = (id) => tags.find((t) => t.id === id)
const personOf = (name) => people.find((p) => p.name === name) || people[0]

const memory = () => {
  const kept = new Map([['kifna.token', 'demo'], ['kifna.cache', JSON.stringify({ who: people[0].name, entries: [], queue: [] })]])
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }
}

let listen = () => {}
const store = createStore({
  post: demo ? demoPost() : talkTo(sheetUrl),
  storage: demo ? memory() : storage,
  onChange: (s) => listen(s),
})

function Face({ who, mood, size, className = '' }) {
  const m = moodOf(mood)
  return <img className={'face ' + className} src={`./faces/${personOf(who).id}-${m.id}.svg`} width={size} height={size} alt="" />
}

export default function App() {
  const [state, setState] = useState(store.state)
  const [tab, setTab] = useState('now')
  const [, tick] = useState(0)

  useEffect(() => {
    listen = setState
    store.sync(Date.now() - 30 * DAY) // a month, to know the usual moods
    const look = () => document.visibilityState === 'visible' && store.sync()
    const timers = [setInterval(look, 15000), setInterval(() => tick((n) => n + 1), 30000)]
    document.addEventListener('visibilitychange', look)
    window.addEventListener('pageshow', look)
    window.addEventListener('online', look)
    return () => {
      timers.forEach(clearInterval)
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('pageshow', look)
      window.removeEventListener('online', look)
    }
  }, [])

  if (!demo && !sheetUrl) return <NotReady />
  if (!state.connected) return <Connect lost={state.status === 'signin'} />
  if (!state.who) return <main className="plain"><p>{state.status === 'offline' ? "Can't reach the sheet. It will try again by itself." : 'Opening…'}</p></main>

  const other = people.find((p) => p.name !== state.who).name
  return (
    <>
      {tab === 'now' && <Now state={state} other={other} />}
      {tab === 'month' && <Month state={state} other={other} />}
      {tab === 'settings' && <Settings state={state} />}
      <nav>
        {[['now', 'Now'], ['month', 'Month'], ['settings', 'Settings']].map(([id, word]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); window.scrollTo(0, 0) }}>{word}</button>
        ))}
      </nav>
    </>
  )
}

// the four moods this person logs most, so the common ones need no scrolling
function usualOf(entries, who) {
  const used = {}
  for (const e of entries) if (e.who === who) used[e.mood] = (used[e.mood] || 0) + 1
  const top = moods.filter((m) => used[m.id]).sort((a, b) => used[b.id] - used[a.id]).slice(0, 4)
  return moods.filter((m) => top.includes(m)) // always in the same order, so they don't jump around
}

function Now({ state, other }) {
  const theirs = latestOf(state.entries, other)
  const mine = latestOf(state.entries, state.who)
  const [fresh, setFresh] = useState(null)
  const top = useRef(null)
  const old = theirs && isOld(theirs.at)
  const mood = theirs && moodOf(theirs.mood)
  const tag = theirs && tagOf(theirs.tag)

  useEffect(() => {
    const color = theirs && !old ? mood.tint : '#F3EEF1'
    document.querySelector('meta[name=theme-color]').content = color
    return () => { document.querySelector('meta[name=theme-color]').content = '#FFFFFF' }
  }, [theirs?.id, theirs?.mood, old])

  const log = (id) => {
    const entry = { id: crypto.randomUUID(), mood: id, at: Date.now() }
    store.save(entry)
    setFresh(entry.id)
    top.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const logged = mine && mine.id === fresh ? mine : null
  const usual = usualOf(state.entries, state.who)
  const groups = [...new Set(moods.map((m) => m.group))].map((title) => [title, moods.filter((m) => m.group === title)])
  if (usual.length === 4) groups.unshift(['Your usual', usual])

  return (
    <main>
      <section className={'them' + (old ? ' old' : '')} style={{ background: theirs && !old ? mood.tint : undefined }} aria-live="polite">
        <Face key={theirs?.id} who={other} mood={theirs?.mood || 'okay'} size={160} />
        <p className="name">{other}</p>
        <h1>{theirs ? mood.word : 'Nothing yet'}</h1>
        {theirs && <p className="time">{ago(theirs.at)}</p>}
        {theirs?.note && <p className="note">“{theirs.note}”</p>}
        {tag && !old && <p className="tag">{tag.word}</p>}
        {theirs && !old && pickerUrl && (mood.out || tag?.out) && <a className="solid" href={pickerUrl}>Pick a place</a>}
      </section>

      <section className="me" ref={top}>
        <div className="mine">
          {mine ? <Face who={state.who} mood={mine.mood} size={56} className={isOld(mine.at) ? 'faded' : ''} /> : null}
          <div>
            <h2>{mine ? `You: ${moodOf(mine.mood).word.toLowerCase()}` : 'How are you?'}</h2>
            <p>{mine ? ago(mine.at) : 'Tap a face to tell ' + other}{state.waiting > 0 && state.status === 'offline' ? '. Not sent yet, no connection' : ''}</p>
          </div>
        </div>
        {logged && <Extra key={logged.id} entry={logged} onDone={() => setFresh(null)} />}
        <div role="group" aria-label="Log your mood">
          {groups.map(([title, list]) => (
            <div key={title}>
              <h3>{title}</h3>
              <div className="grid" role="group" aria-label={title}>
                {list.map((m) => (
                  <button key={m.id} onClick={() => log(m.id)}>
                    <Face who={state.who} mood={m.id} size={72} />
                    <span>{m.word}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

// right after a mood is saved: a tag, a note, or taking it back
function Extra({ entry, onDone }) {
  const [note, setNote] = useState(entry.note)
  const { who, ...own } = entry
  const saveNote = () => note.trim() !== entry.note && store.save({ ...own, note: note.trim() })
  return (
    <div className="extra">
      <div className="tags" role="group" aria-label="Add a tag">
        {tags.map((t) => (
          <button key={t.id} aria-pressed={entry.tag === t.id} onClick={() => store.save({ ...own, note: note.trim(), tag: entry.tag === t.id ? '' : t.id })}>{t.word}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); saveNote(); onDone() }}>
        <input value={note} maxLength={80} placeholder="Add a note" aria-label="Add a note" enterKeyHint="done" onChange={(e) => setNote(e.target.value)} onBlur={saveNote} />
        <button className="solid">Done</button>
      </form>
      <button className="text" onMouseDown={(e) => e.preventDefault()} onClick={() => { store.remove(entry.id); onDone() }}>Undo this mood</button>
    </div>
  )
}

function Month({ state, other }) {
  const [first, setFirst] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [day, setDay] = useState(() => new Date().getDate())
  const next = new Date(first.getFullYear(), first.getMonth() + 1, 1)
  const thisMonth = next > new Date()
  useEffect(() => { store.sync(first.getTime(), next.getTime()) }, [first])

  const go = (n) => { setFirst(new Date(first.getFullYear(), first.getMonth() + n, 1)); setDay(null) }
  const inMonth = state.entries.filter((e) => e.at >= first && e.at < next)
  const on = (d) => inMonth.filter((e) => new Date(e.at).getDate() === d)
  const count = Math.round((next - first) / 864e5)
  const lead = (first.getDay() + 6) % 7
  const picked = day ? on(day) : []
  const today = thisMonth ? new Date().getDate() : null

  return (
    <main className="month">
      <header>
        <button className="arrow" aria-label="Earlier month" onClick={() => go(-1)}>‹</button>
        <h1>{first.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h1>
        <button className="arrow" aria-label="Later month" disabled={thisMonth} onClick={() => go(1)}>›</button>
      </header>
      <div className="week" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="days">
        {Array.from({ length: count }, (_, i) => {
          const d = i + 1
          const list = on(d)
          const pair = [other, state.who].map((name) => latestOf(list, name)).filter(Boolean)
          return (
            <button key={d} style={i ? undefined : { gridColumnStart: lead + 1 }} className={d === today ? 'today' : ''} aria-pressed={day === d}
              disabled={today && d > today} onClick={() => setDay(d)}
              aria-label={`${d}. ${pair.map((e) => `${e.who} ${moodOf(e.mood).word}`).join(', ') || 'nothing logged'}`}>
              <span>{d}</span>
              <span className="pair">{pair.map((e) => <Face key={e.who} who={e.who} mood={e.mood} size={26} />)}</span>
            </button>
          )
        })}
      </div>
      {day && (
        <section className="list">
          <h2>{new Date(first.getFullYear(), first.getMonth(), day).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
          {picked.length === 0 && <p className="soft">Nothing logged this day.</p>}
          {picked.map((e) => (
            <div className="row" key={e.id}>
              <Face who={e.who} mood={e.mood} size={44} />
              <div>
                <p><b>{e.who}</b> {moodOf(e.mood).word.toLowerCase()}</p>
                <p className="soft">{clock(e.at)}{tagOf(e.tag) ? ', ' + tagOf(e.tag).word : ''}</p>
                {e.note && <p>“{e.note}”</p>}
              </div>
              {e.who === state.who && <Delete id={e.id} />}
            </div>
          ))}
        </section>
      )}
    </main>
  )
}

function Delete({ id }) {
  const [sure, setSure] = useState(false)
  return <button className="text" onBlur={() => setSure(false)} onClick={() => (sure ? store.remove(id) : setSure(true))}>{sure ? 'Tap to delete' : 'Delete'}</button>
}

function Settings({ state }) {
  const [message, setMessage] = useState('')
  const save = async () => {
    setMessage('Getting everything…')
    try {
      const all = await store.everything()
      const cell = (v) => `"${String(v).replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`
      const lines = [['When', 'Who', 'Mood', 'Tag', 'Note'], ...all.map((e) => [new Date(e.at).toLocaleString(), e.who, moodOf(e.mood).word, tagOf(e.tag)?.word || '', e.note])]
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
      link.download = 'kifna.csv'
      link.click()
      setMessage(`Saved ${all.length} moods to kifna.csv`)
    } catch { setMessage("Couldn't reach the sheet. Check your connection and try again.") }
  }
  return (
    <main className="settings">
      <header><h1>Settings</h1></header>
      <p>This phone logs moods as <b>{state.who}</b>.</p>
      <p className="soft">{state.waiting ? `${state.waiting} change${state.waiting > 1 ? 's' : ''} waiting to be sent.` : state.status === 'offline' ? "Can't reach the sheet right now." : 'Everything is saved in the sheet.'}</p>
      <button className="solid" onClick={async () => { setMessage('Refreshing…'); await store.sync(); setMessage(store.state().status === 'ok' ? 'Up to date' : "Couldn't reach the sheet. Check your connection and try again.") }}>Refresh</button>
      <button className="line" onClick={save}>Export everything</button>
      <button className="line" onClick={() => confirm(`Sign out on this phone?${state.waiting ? ' Moods not sent yet will be lost.' : ' Your moods stay in the sheet.'}`) && store.disconnect()}>Sign out on this phone</button>
      <p role="status" className="soft">{message}</p>
    </main>
  )
}

const signInErrors = {
  password: "That password isn't right.",
  wait: 'Too many wrong tries. Signing in opens again at the next full hour.',
  setup: "The script has no password yet, or it's shorter than 6 characters. Add it in Script Properties.",
  name: "The script doesn't know that name. It has to match PEOPLE in the script.",
}

// a page opened inside another Android app, which often forgets the sign-in when it closes
const insideApp = /; wv\)/.test(navigator.userAgent)

function Connect({ lost }) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(lost ? 'The password was changed. Type the new one. Nothing on this phone is lost.' : '')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name) return setError('Pick who you are first.')
    if (!password.trim()) return setError('Type the password.')
    setBusy(true)
    setError('')
    try {
      await store.connect(name, password.trim())
    } catch (err) {
      setError(signInErrors[err.message] || "Couldn't reach the sheet. Check your connection and try again.")
      setBusy(false)
    }
  }
  return (
    <main className="connect">
      <h1>Kifna</h1>
      <p>Who are you?</p>
      <div className="who" role="group" aria-label="Who are you?">
        {people.map((p) => (
          <button key={p.id} type="button" aria-pressed={name === p.name} onClick={() => { setName(p.name); setError('') }}>
            <Face who={p.name} mood={name === p.name ? 'great' : 'okay'} size={112} />
            {p.name}
          </button>
        ))}
      </div>
      <form onSubmit={submit}>
        {/* not shown: tells the phone's password manager whose password to save and fill in */}
        <input type="text" name="username" autoComplete="username" value={name} readOnly hidden />
        <input type="password" name="password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} aria-label="Password" aria-describedby="sign-in-error" placeholder="The password you share" autoComplete="current-password" />
        <p id="sign-in-error" className="error" aria-live="polite">{error}</p>
        <button className="solid" disabled={busy}>{busy ? 'Checking…' : 'Open Kifna'}</button>
      </form>
      <p className="soft">{insideApp ? 'This window may forget you when it closes. Open Kifna in your browser and you only do this once.' : 'You only do this once per phone.'}</p>
    </main>
  )
}

function NotReady() {
  return (
    <main className="connect">
      <div className="couple">{people.map((p) => <Face key={p.id} who={p.name} mood="sleepy" size={120} />)}</div>
      <h1>Kifna</h1>
      <p>The sheet isn't connected yet. You can look around with made-up moods.</p>
      <a className="solid" href="?demo">Open the demo</a>
    </main>
  )
}
