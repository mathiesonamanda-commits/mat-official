import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, uid, type Event, type Media as M } from '../db'
import { ClipRow, useRefMap } from '../components/shared'
import { evTitle, fmtD } from '../util'

/** Stores the file itself in IndexedDB on this device. Nothing is uploaded. */
export async function addMedia(eventId: string, file: File) {
  const m: M = { id: uid('v'), eventId, kind: file.type.startsWith('image') ? 'photo' : 'video', name: file.name, hasFile: true }
  await db.transaction('rw', db.media, db.files, async () => {
    await db.media.add(m)
    await db.files.add({ id: m.id, blob: file })
  })
  return m.id
}

export default function Media() {
  const nav = useNavigate()
  const [rule, setRule] = useState('')
  const [evt, setEvt] = useState('')
  const [tag, setTag] = useState('')
  const refs = useRefMap()
  const events = useLiveQuery(() => db.events.orderBy('date').reverse().toArray(), [], [] as Event[])
  const media = useLiveQuery(() => db.media.toArray(), [], [] as M[])
  const allClips = useLiveQuery(() => db.clips.toArray(), [], [])
  const evMap = new Map(events.map((e) => [e.id, e]))
  const tags = [...new Set(allClips.flatMap((c) => c.refIds.flatMap((i) => refs.get(i)?.topics ?? [])))].sort()
  const nos = [...new Set([...refs.values()].map((r) => r.ruleNo))].sort((a, b) => a - b)
  const clips = allClips.filter((c) =>
    (!rule || c.refIds.some((i) => String(refs.get(i)?.ruleNo) === rule)) &&
    (!evt || c.eventId === evt) &&
    (!tag || c.refIds.some((i) => refs.get(i)?.topics.includes(tag))))
  const groups = events.filter((e) => media.some((m) => m.eventId === e.id))

  return (
    <>
      <h2>Media</h2>
      <div className="banner">Match video shows minors. Media stays on this device and is never uploaded. Check your state association's policy before sharing any clip.</div>
      <div className="row">
        <select className="f sp" value={rule} onChange={(e) => setRule(e.target.value)}>
          <option value="">All rules</option>
          {nos.map((n) => <option key={n} value={n}>Rule {n}</option>)}
        </select>
        <select className="f sp" value={evt} onChange={(e) => setEvt(e.target.value)}>
          <option value="">All events</option>
          {events.map((e) => <option key={e.id} value={e.id}>{evTitle(e)}</option>)}
        </select>
        <select className="f sp" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">All tags</option>
          {tags.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <h3>Tagged clips ({clips.length})</h3>
      <div className="card list">{clips.map((c) => <ClipRow key={c.id} c={c} />)}{!clips.length && <p className="empty">No clips match.</p>}</div>
      <h3>By event</h3>
      {groups.map((e) => (
        <div key={e.id} className="card">
          <b>{evTitle(evMap.get(e.id))}</b> <span className="small muted">{fmtD(e.date)}</span>
          <div className="list">
            {media.filter((m) => m.eventId === e.id).map((m) => (
              <div key={m.id} className="item" onClick={() => nav(`/media/${m.id}`)}>
                <div className="thumb">{m.kind === 'photo' ? '📷' : '🎬'}</div>
                <div className="sp">{m.name}<div className="small muted">{allClips.filter((c) => c.mediaId === m.id).length} clips</div></div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="small muted">Add videos and photos from a match's page in Schedule so they're grouped with that match.</p>
    </>
  )
}
