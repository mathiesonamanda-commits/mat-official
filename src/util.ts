import type { Event } from './db'

const pad = (n: number) => String(n).padStart(2, '0')
/** Local-date ISO string (not UTC), so "today" matches the official's calendar. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayIso = () => isoDate(new Date())
export const addDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return isoDate(d)
}
export const fmtT = (s: number) => {
  s = Math.max(0, Math.round(s))
  return `${Math.floor(s / 60)}:${pad(s % 60)}`
}
export const fmtD = (d: string) =>
  new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
export const evTitle = (e?: Event) => (e ? `${e.home} vs ${e.away}` : 'No event')
export const directionsUrl = (e: Event) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${e.venue} ${e.address}`)}`
export const fmtTime = (t: string) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, newlines in quotes). */
export function parseCSV(t: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], f = '', q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"' && t[i + 1] === '"') { f += '"'; i++ }
      else if (c === '"') q = false
      else f += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = '' }
    else if (c !== '\r') f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  return rows
}

/** Parse VEVENTs from an .ics file into partial events. */
export function parseICS(text: string) {
  text = text.replace(/\r?\n[ \t]/g, '')
  const out: { date: string; time: string; summary: string; location: string }[] = []
  for (const b of text.split('BEGIN:VEVENT').slice(1)) {
    const g = (k: string) => (b.match(new RegExp('^' + k + '[^:\\n]*:(.*)$', 'm')) || [])[1]?.trim() ?? ''
    const ds = g('DTSTART')
    if (!ds) continue
    let d: Date
    if (ds.endsWith('Z')) {
      d = new Date(Date.UTC(+ds.slice(0, 4), +ds.slice(4, 6) - 1, +ds.slice(6, 8), +ds.slice(9, 11), +ds.slice(11, 13)))
    } else d = new Date(+ds.slice(0, 4), +ds.slice(4, 6) - 1, +ds.slice(6, 8), +ds.slice(9, 11) || 0, +ds.slice(11, 13) || 0)
    const unesc = (s: string) => s.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ')
    out.push({
      date: isoDate(d),
      time: ds.length > 9 ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '',
      summary: unesc(g('SUMMARY')),
      location: unesc(g('LOCATION')),
    })
  }
  return out
}
