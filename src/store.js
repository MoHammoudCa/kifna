// The moods on this phone, and the ones waiting to be sent.
//
// A mood is saved here first and sent right after, so logging works without signal.
// The sheet is the truth: whatever it answers replaces the copy here, then the waiting changes go back on top.

const TOKEN = 'kifna.token'
const CACHE = 'kifna.cache'
export const DAY = 864e5

export function applyQueue(entries, queue) {
  const all = new Map(entries.map((e) => [e.id, e]))
  for (const op of queue) op.t === 'add' ? all.set(op.entry.id, op.entry) : all.delete(op.id)
  return [...all.values()].sort((a, b) => a.at - b.at)
}

export const latestOf = (entries, who) => entries.filter((e) => e.who === who).at(-1) || null

export function createStore({ post, storage, onChange }) {
  const read = (k) => { try { return storage.getItem(k) } catch { return null } }
  const write = (k, v) => { try { v === null ? storage.removeItem(k) : storage.setItem(k, v) } catch { /* private mode: carry on from memory */ } }

  let token = read(TOKEN)
  for (const old of ['kifna.key', 'kifna.password']) write(old, null) // from earlier ways to sign in
  let who = null
  let entries = []
  let queue = []
  let status = 'idle'
  let chain = Promise.resolve()
  try {
    const saved = JSON.parse(read(CACHE) || 'null')
    if (saved) ({ who, entries, queue } = saved)
  } catch { /* a broken copy is filled again from the sheet */ }

  const state = () => ({ connected: !!(token && who), who, entries: applyQueue(entries, queue), waiting: queue.length, status })
  const publish = (next) => {
    if (next) status = next
    if (token) write(CACHE, JSON.stringify({ who, entries, queue }))
    onChange(state())
  }

  // one request at a time, so an old answer can never overwrite a newer change
  const inLine = (work) => {
    const run = chain.then(work)
    chain = run.catch(() => {})
    return run
  }

  const guard = async (work) => {
    if (!token) return
    try {
      await work()
    } catch (err) {
      if (['signin', 'setup'].includes(err.message)) {
        token = null
        write(TOKEN, null)
        publish('signin')
      } else publish('offline')
    }
  }

  async function send() {
    if (!queue.length) return
    const sending = queue.slice(0, 200)
    const answer = await post({ token, action: 'push', ops: sending })
    const refused = new Set(answer.refused)
    entries = applyQueue(entries, sending.filter((op) => !refused.has(op.entry?.id || op.id)))
    queue = queue.filter((op) => !sending.includes(op))
    if (queue.length) await send()
  }

  async function pull(from, to) {
    const got = await post({ token, action: 'pull', from, to })
    const kept = entries.filter((e) => e.at < from || e.at >= to)
    const latest = Object.values(got.latest).filter((e) => e.at < from || e.at >= to)
    // a mood deleted on the other phone can't linger as the latest one
    const newest = Object.fromEntries(Object.values(got.latest).map((e) => [e.who, e.at]))
    const stale = (e) => e.at > (newest[e.who] ?? -1)
    entries = applyQueue([...kept.filter((e) => !stale(e)), ...latest, ...got.entries], [])
  }

  const store = {
    state,
    sync: (from = Date.now() - 2 * DAY, to = Date.now() + DAY) => inLine(() => guard(async () => {
      await send()
      await pull(from, to)
      publish('ok')
    })),
    // the same mood saved again with a tag or a note replaces the first one
    save(entry) {
      queue = [...queue, { t: 'add', entry: { tag: '', note: '', ...entry, who } }]
      publish()
      return store.sync()
    },
    remove(id) {
      queue = [...queue, { t: 'remove', id }]
      publish()
      return store.sync()
    },
    async connect(name, typed) {
      // the password itself isn't kept on the phone, only what the script gives back for it
      const got = await post({ password: typed, who: name, action: 'hello' })
      // another person on this phone starts fresh
      if (who && who !== name) { entries = []; queue = [] }
      token = got.token
      who = name
      write(TOKEN, token)
      publish('ok')
      await store.sync()
    },
    disconnect() {
      token = who = null
      entries = []
      queue = []
      write(TOKEN, null)
      write(CACHE, null)
      onChange(state())
    },
    everything: () => inLine(async () => {
      await send()
      return (await post({ token, action: 'pull', from: 0, to: Date.now() + DAY })).entries
    }),
  }
  return store
}

export function talkTo(url) {
  return async (body) => {
    // sent as plain text on purpose: it keeps the browser from asking Google's server for permission first
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40000),
    })
    if (!res.ok) throw new Error('http ' + res.status)
    const out = JSON.parse(await res.text())
    if (out.error) throw new Error(out.error)
    return out
  }
}
