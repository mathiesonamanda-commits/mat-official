import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, TEMPLATES, uid, type Note, type TemplateKey } from '../db'
import { Modal, NoteRow, useRefMap } from '../components/shared'
import { evTitle, todayIso } from '../util'

export async function newNote(eventId: string | null, template: TemplateKey) {
  const e = eventId ? await db.events.get(eventId) : undefined
  const n: Note = {
    id: uid('n'), eventId, template,
    title: e ? `${evTitle(e)}: ${TEMPLATES[template].name.toLowerCase()}` : TEMPLATES[template].name,
    fields: {}, refIds: [], clipIds: [], created: todayIso(),
  }
  await db.notes.add(n)
  return n.id
}

/** Counts how often each topic shows up across tagged notes and clips (this season = Aug 1 onward). */
function usePatterns() {
  const refs = useRefMap()
  const notes = useLiveQuery(() => db.notes.toArray(), [], [])
  const clips = useLiveQuery(() => db.clips.toArray(), [], [])
  const now = new Date()
  const seasonStart = `${now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1}-08-01`
  const cnt: Record<string, number> = {}
  for (const x of [...notes.filter((n) => n.created >= seasonStart), ...clips])
    new Set(x.refIds.flatMap((i) => refs.get(i)?.topics ?? [])).forEach((t) => (cnt[t] = (cnt[t] ?? 0) + 1))
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3)
}

export default function Journal() {
  const nav = useNavigate()
  const [f, setF] = useState<TemplateKey | ''>('')
  const [picking, setPicking] = useState(false)
  const notes = useLiveQuery(() => db.notes.orderBy('created').reverse().toArray(), [], [] as Note[]).filter((n) => !f || n.template === f)
  const top = usePatterns()
  return (
    <>
      <div className="row"><h2 className="sp">Journal</h2><button className="btn pri" onClick={() => setPicking(true)}>+ Note</button></div>
      {top.length > 0 && (
        <div className="card hl">
          <b>Patterns this season</b>
          {top.map(([t, n]) => <div key={t}>You've flagged <b>{t}</b> {n} time{n > 1 ? 's' : ''} across notes and clips.</div>)}
        </div>
      )}
      <div className="row" style={{ marginBottom: 8 }}>
        <span className={`chip ${!f ? 'on' : ''}`} onClick={() => setF('')}>All</span>
        {(Object.keys(TEMPLATES) as TemplateKey[]).map((k) => (
          <span key={k} className={`chip ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>{TEMPLATES[k].name}</span>
        ))}
      </div>
      <div className="card list">{notes.map((n) => <NoteRow key={n.id} n={n} />)}{!notes.length && <p className="empty">No notes yet.</p>}</div>
      {picking && (
        <Modal onClose={() => setPicking(false)}>
          <h2>New note</h2>
          {(Object.keys(TEMPLATES) as TemplateKey[]).map((k) => (
            <button key={k} className="btn" style={{ width: '100%', margin: '4px 0', textAlign: 'left' }} onClick={async () => nav(`/journal/${await newNote(null, k)}?edit=1`)}>
              {TEMPLATES[k].name}
            </button>
          ))}
        </Modal>
      )}
    </>
  )
}
