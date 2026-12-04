import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { db, TEMPLATES, type Clip, type Note } from '../db'
import { Back, CitePicker, ClipRow, RefChips } from '../components/shared'
import { evTitle, fmtD, fmtT } from '../util'

function Editor({ note }: { note: Note }) {
  const nav = useNavigate()
  const [n, setN] = useState(note)
  const [citing, setCiting] = useState(false)
  const events = useLiveQuery(() => db.events.orderBy('date').reverse().toArray(), [], [])
  const clips = useLiveQuery(
    () => (n.eventId ? db.clips.where('eventId').equals(n.eventId).sortBy('t') : db.clips.toArray()),
    [n.eventId], [] as Clip[],
  )
  const T = TEMPLATES[n.template]
  // Autosave so nothing is lost if the official walks out of the gym mid-note.
  useEffect(() => { const t = setTimeout(() => db.notes.put(n), 400); return () => clearTimeout(t) }, [n])
  const done = async () => { await db.notes.put(n); nav(`/journal/${n.id}`, { replace: true }) }
  const remove = async () => { if (confirm('Delete this note?')) { await db.notes.delete(n.id); nav('/journal', { replace: true }) } }
  return (
    <>
      <button className="back" onClick={done}>‹ Done</button>
      <h2>{T.name}</h2>
      <label>Title</label>
      <input className="f" value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} />
      <label>Event</label>
      <select className="f" value={n.eventId ?? ''} onChange={(e) => setN({ ...n, eventId: e.target.value || null })}>
        <option value="">None</option>
        {events.map((e) => <option key={e.id} value={e.id}>{evTitle(e)} ({fmtD(e.date)})</option>)}
      </select>
      {T.fields.map(([k, l]) => (
        <div key={k}>
          <label>{l}</label>
          <textarea className="f" value={n.fields[k] ?? ''} onChange={(e) => setN({ ...n, fields: { ...n.fields, [k]: e.target.value } })} />
        </div>
      ))}
      <label>Rule tags</label>
      <div><RefChips ids={n.refIds} /><button className="btn sm" onClick={() => setCiting(true)}>📘 Cite rule</button></div>
      <label>Link a video moment</label>
      <div>
        {clips.map((c) => (
          <span key={c.id} className={`chip ${n.clipIds.includes(c.id) ? 'on' : ''}`}
            onClick={() => setN({ ...n, clipIds: n.clipIds.includes(c.id) ? n.clipIds.filter((x) => x !== c.id) : [...n.clipIds, c.id] })}>
            ▶ {fmtT(c.t)} {c.label.slice(0, 28)}
          </span>
        ))}
        {!clips.length && <span className="small muted">No clips for this event yet.</span>}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn pri" onClick={done}>Save</button>
        <span className="sp" />
        <button className="btn" style={{ color: 'var(--warn)' }} onClick={remove}>Delete</button>
      </div>
      {citing && <CitePicker value={n.refIds} onDone={(ids) => setN({ ...n, refIds: ids })} onClose={() => setCiting(false)} />}
    </>
  )
}

export default function NotePage() {
  const id = useParams().id!
  const edit = useSearchParams()[0].get('edit')
  const n = useLiveQuery(() => db.notes.get(id), [id])
  const e = useLiveQuery(() => (n?.eventId ? db.events.get(n.eventId) : undefined), [n?.eventId])
  const clips = useLiveQuery(async () => (await db.clips.bulkGet(n?.clipIds ?? [])).filter((c): c is Clip => !!c), [n?.clipIds.join()], [] as Clip[])
  if (!n) return <Back to="/journal" label="Journal" />
  if (edit) return <Editor key={n.id} note={n} />
  const T = TEMPLATES[n.template]
  return (
    <>
      <Back to="/journal" label="Journal" />
      <div className="row"><h2 className="sp">{n.title}</h2><Link className="btn sm" to={`/journal/${id}?edit=1`} replace>Edit</Link></div>
      <div className="small muted">
        {T.name} · {fmtD(n.created)}
        {e && <> · <Link to={`/schedule/${e.id}`}>{evTitle(e)}</Link></>}
      </div>
      <div style={{ margin: '8px 0' }}><RefChips ids={n.refIds} /></div>
      {T.fields.map(([k, l]) => (
        <div key={k} className="card"><div className="small muted">{l}</div><div style={{ whiteSpace: 'pre-wrap' }}>{n.fields[k] || '—'}</div></div>
      ))}
      {clips.length > 0 && (
        <>
          <h3>Linked clips</h3>
          <div className="card list">{clips.map((c) => <ClipRow key={c.id} c={c} />)}</div>
        </>
      )}
    </>
  )
}
