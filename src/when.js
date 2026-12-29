const FADE = 12 * 36e5

export const isOld = (at, now = Date.now()) => now - at > FADE

const midnight = (t) => new Date(t).setHours(0, 0, 0, 0)
export const clock = (at) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

export function ago(at, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - at) / 6e4))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const days = Math.round((midnight(now) - midnight(at)) / 864e5)
  if (days === 0) return `today at ${clock(at)}`
  if (days === 1) return `yesterday at ${clock(at)}`
  return new Date(at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })
}
