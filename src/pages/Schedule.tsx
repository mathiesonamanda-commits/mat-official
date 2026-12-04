import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, uid, type Event, type Level } from '../db'
import { Modal } from '../components/shared'
import { evTitle, fmtD, fmtTime, isoDate, parseICS, todayIso } from '../util'

export const LEVELS: Level[] = ['Varsity', 'JV', 'Middle School', 'Youth', 'Tournament']

export function EventRow({ e }: { e: Event }) {
  const nav = useNavigate()
  const nN = useLiveQuery(() => db.notes.where('eventId').equals(e.id).count(), [e.id], 0)
  const nM = useLiveQuery(() => db.media.where('eventId').equals(e.id).count(), [e.id], 0)
  return (
    <div className="item" onClick={() => nav(`/schedule/${e.id}`)}>
      <div className="thumb" style={{ flexDirection: 'column', fontSize: 11 }}>
        {fmtD(e.date).split(',')[0]}
        <b>{new Date(e.date + 'T12:00').getDate()}</b>
      </div>
      <div className="sp">
        <b>{evTitle(e)}</b>
        <div className="small muted">{fmtTime(e.time)} · {e.level} · {e.venue}</div>
      </div>
      <span className="small muted">📝{nN} 🎬{nM}</span>
    </div>
  )
}

export function EventEditor({ initial, onClose }: { initial?: Event; onClose: () => void }) {
  const nav = useNavigate()
  const [e, setE] = useState<Event>(
    initial ?? { id: uid('e'), date: todayIso(), time: '18:00', level: 'Varsity', home: '', away: '', venue: '', address: '', crew: [], assigner: '', fee: 0, miles: 0 },
  )
  const [crew, setCrew] = useState(e.crew.join(', '))
  const set = (p: Partial<Event>) => setE({ ...e, ...p })
  const f = (k: keyof Event, label: string, type = 'text') => (
    <>
      <label>{label}</label>
      <input className="f" type={type} value={String(e[k] ?? '')} onChange={(ev) => set({ [k]: type === 'number' ? +ev.target.value || 0 : ev.target.value })} />
    </>
  )
  const save = async () => {
    await db.events.put({ ...e, crew: crew.split(',').map((s) => s.trim()).filter(Boolean) })
    onClose()
    if (!initial) nav(`/schedule/${e.id}`)
  }
  const remove = async () => {
    if (!confirm('Delete this event? Its notes stay in your journal.')) return
    await db.events.delete(e.id)
    onClose()
    nav('/schedule')
  }
  return (
    <Modal onClose={onClose}>
      <h2>{initial ? 'Edit' : 'New'} event</h2>
      <div className="row"><div className="sp">{f('date', 'Date', 'date')}</div><div className="sp">{f('time', 'Time', 'time')}</div></div>
      <label>Level</label>
      <select className="f" value={e.level} onChange={(ev) => set({ level: ev.target.value as Level })}>
        {LEVELS.map((l) => <option key={l}>{l}</option>)}
      </select>
      <div className="row"><div className="sp">{f('home', 'Home team / event')}</div><div className="sp">{f('away', 'Opponent(s)')}</div></div>
      {f('venue', 'Venue')}
      {f('address', 'Address')}
      <label>Crew partners (comma separated)</label>
      <input className="f" value={crew} onChange={(ev) => setCrew(ev.target.value)} />
      {f('assigner', 'Assigner')}
      <div className="row"><div className="sp">{f('fee', 'Fee ($)', 'number')}</div><div className="sp">{f('miles', 'Mileage', 'number')}</div></div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn pri" onClick={save}>Save</button>
        <button className="btn" onClick={onClose}>Cancel</button>
        <span className="sp" />
        {initial && <button className="btn" style={{ color: 'var(--warn)' }} onClick={remove}>Delete</button>}
      </div>
    </Modal>
  )
}

function Calendar({ events }: { events: Event[] }) {
  const nav = useNavigate()
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
  const today = todayIso()
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 8 }}>
        <button className="btn sm" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))}>‹</button>
        <b className="sp" style={{ textAlign: 'center' }}>{m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b>
        <button className="btn sm" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))}>›</button>
      </div>
      <div className="cal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, k) => <div key={k} className="muted">{d}</div>)}
        {Array.from({ length: m.getDay() }, (_, k) => <div key={'b' + k} />)}
        {Array.from({ length: days }, (_, k) => {
          const ds = isoDate(new Date(m.getFullYear(), m.getMonth(), k + 1))
          const es = events.filter((e) => e.date === ds)
          return (
            <div key={ds} className={`d ${es.length ? 'has' : ''} ${ds === today ? 'today' : ''}`} onClick={() => es.length && nav(`/schedule/${es[0].id}`)}>
              {k + 1}{es.length ? <><br />•</> : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Schedule() {
  const [mode, setMode] = useState<'list' | 'cal'>('list')
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState('')
  const events = useLiveQuery(() => db.events.toArray(), [], [] as Event[]).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const today = todayIso()
  const past = events.filter((e) => e.date < today)
  const byLvl: Record<string, number> = {}
  past.forEach((e) => (byLvl[e.level] = (byLvl[e.level] ?? 0) + 1))
  const fee = past.reduce((s, e) => s + (e.fee || 0), 0)
  const mi = past.reduce((s, e) => s + (e.miles || 0), 0)

  const importICS = async (file?: File) => {
    if (!file) return
    const items = parseICS(await file.text())
    await db.events.bulkPut(items.map((it) => {
      const [h, a] = it.summary.split(/\s+(?:vs\.?|@|at)\s+/i)
      return { id: uid('e'), date: it.date, time: it.time, level: 'Varsity' as Level, home: h || it.summary, away: a ?? '', venue: it.location, address: '', crew: [], assigner: 'Imported', fee: 0, miles: 0 }
    }))
    setMsg(`Imported ${items.length} events. Check the level on each one.`)
  }

  return (
    <>
      <div className="row"><h2 className="sp">Schedule</h2><button className="btn pri" onClick={() => setAdding(true)}>+ Event</button></div>
      <div className="seg">
        <button className={mode === 'list' ? 'on' : ''} onClick={() => setMode('list')}>List</button>
        <button className={mode === 'cal' ? 'on' : ''} onClick={() => setMode('cal')}>Calendar</button>
      </div>
      {mode === 'list' ? (
        <>
          <h3>Upcoming</h3>
          <div className="card list">{events.filter((e) => e.date >= today).map((e) => <EventRow key={e.id} e={e} />)}{!events.some((e) => e.date >= today) && <p className="empty">Nothing scheduled.</p>}</div>
          <h3>Past</h3>
          <div className="card list">{[...past].reverse().map((e) => <EventRow key={e.id} e={e} />)}{!past.length && <p className="empty">None yet.</p>}</div>
        </>
      ) : <Calendar events={events} />}
      <h3>Season stats (matches worked)</h3>
      <div className="card">
        <div className="row">{Object.entries(byLvl).map(([k, v]) => <div key={k} className="sp"><div className="stat">{v}</div><div className="small muted">{k}</div></div>)}</div>
        <div className="small muted" style={{ marginTop: 8 }}>Fees ${fee} · {mi} miles</div>
      </div>
      <div className="card">
        <b>Import</b>
        <p className="small muted">Import a calendar file (.ics) exported from your assigning platform or calendar app.</p>
        <input type="file" accept=".ics,text/calendar" onChange={(e) => importICS(e.target.files?.[0])} />
        {msg && <div className="small" style={{ marginTop: 6 }}>{msg}</div>}
      </div>
      {adding && <EventEditor onClose={() => setAdding(false)} />}
    </>
  )
}
