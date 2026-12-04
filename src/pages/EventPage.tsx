import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db'
import { Back, ClipRow, NoteRow } from '../components/shared'
import { EventEditor } from './Schedule'
import { newNote } from './Journal'
import { addMedia } from './Media'
import { directionsUrl, evTitle, fmtD, fmtTime } from '../util'

export default function EventPage() {
  const id = useParams().id!
  const nav = useNavigate()
  const e = useLiveQuery(() => db.events.get(id), [id])
  const notes = useLiveQuery(() => db.notes.where('eventId').equals(id).toArray(), [id], [])
  const media = useLiveQuery(() => db.media.where('eventId').equals(id).toArray(), [id], [])
  const clips = useLiveQuery(() => db.clips.where('eventId').equals(id).sortBy('t'), [id], [])
  const [edit, setEdit] = useState(false)
  if (!e) return <Back to="/schedule" label="Schedule" />
  const reflect = async (t: 'reflection' | 'call') => nav(`/journal/${await newNote(id, t)}?edit=1`)
  return (
    <>
      <Back to="/schedule" label="Schedule" />
      <div className="row"><h2 className="sp">{evTitle(e)}</h2><button className="btn sm" onClick={() => setEdit(true)}>Edit</button></div>
      <div className="card">
        <div>📅 {fmtD(e.date)} · {fmtTime(e.time)}</div>
        <div>🏷 {e.level}</div>
        <div>📍 {e.venue} <span className="muted small">{e.address}</span></div>
        <div>👥 Crew: {e.crew.join(', ') || 'Solo'}</div>
        <div>📋 Assigner: {e.assigner || '—'}</div>
        <div>💵 ${e.fee || 0} · 🚗 {e.miles || 0} mi</div>
        <div className="row" style={{ marginTop: 10 }}>
          <a className="btn acc" target="_blank" rel="noreferrer" href={directionsUrl(e)}>Directions</a>
          <button className="btn" onClick={() => reflect('reflection')}>+ Reflection</button>
          <button className="btn" onClick={() => reflect('call')}>+ Call breakdown</button>
        </div>
      </div>
      <h3>Journal</h3>
      <div className="card list">{notes.map((n) => <NoteRow key={n.id} n={n} />)}{!notes.length && <p className="empty">No notes yet.</p>}</div>
      <h3>Media &amp; clips</h3>
      <div className="card list">
        {media.map((m) => (
          <div key={m.id} className="item" onClick={() => nav(`/media/${m.id}`)}>
            <div className="thumb">{m.kind === 'photo' ? '📷' : '🎬'}</div><div className="sp">{m.name}</div>
          </div>
        ))}
        {clips.map((c) => <ClipRow key={c.id} c={c} showEvent={false} />)}
        {!media.length && <p className="empty">No media yet.</p>}
        <label className="btn sm" style={{ display: 'inline-block', marginTop: 8 }}>
          + Add video or photo
          <input type="file" accept="video/*,image/*" hidden onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) nav(`/media/${await addMedia(id, f)}`) }} />
        </label>
      </div>
      {edit && <EventEditor initial={e} onClose={() => setEdit(false)} />}
    </>
  )
}
