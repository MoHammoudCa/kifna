// Where a phone keeps its sign-in and its copy of the moods.
//
// localStorage is small and shared by every site on this address, so another site can fill it up.
// Everything also goes into IndexedDB, which has far more room, and is read back from there if localStorage has nothing.

const KEYS = ['kifna.token', 'kifna.cache']
const kept = new Map()
let db = null

const local = {
  get(k) { try { return localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, v); return true } catch { return false } },
  del(k) { try { localStorage.removeItem(k) } catch { /* nothing kept */ } },
}

const done = (request) => new Promise((ok, no) => {
  request.onsuccess = () => ok(request.result)
  request.onerror = () => no(request.error)
})

const put = (k, v) => {
  try {
    const store = db?.transaction('kept', 'readwrite').objectStore('kept')
    v === null ? store?.delete(k) : store?.put(v, k)
  } catch { /* localStorage has it */ }
}

async function fromDb() {
  const request = indexedDB.open('kifna', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('kept')
  db = await done(request)
  const store = db.transaction('kept').objectStore('kept')
  return Promise.all(KEYS.map((k) => done(store.get(k))))
}

// call once before the page starts; a browser that never answers doesn't hold it up for long
export async function loadKept() {
  const late = new Promise((ok) => setTimeout(ok, 2000, []))
  const saved = await Promise.race([fromDb().catch(() => []), late])
  KEYS.forEach((k, i) => {
    const v = local.get(k) ?? saved[i] ?? null
    if (v !== null) { kept.set(k, v); put(k, v) }
  })
  navigator.storage?.persist?.().catch(() => {}) // asks the browser not to clear this when space runs low
}

export const storage = {
  getItem: (k) => kept.get(k) ?? local.get(k),
  setItem(k, v) {
    kept.set(k, v)
    // an older value left behind would win over the new one next time
    if (!local.set(k, v)) local.del(k)
    put(k, v)
  },
  removeItem(k) {
    kept.delete(k)
    local.del(k)
    put(k, null)
  },
}
