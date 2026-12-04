import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db, SRC, TEMPLATES, type Clip, type Note, type RuleRef } from '../db'
import { evTitle, fmtD, fmtT } from '../util'

export function Modal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">{children}</div>
    </div>
  )
}

export const useRefs = () => useLiveQuery(() => db.refs.toArray(), [], [] as RuleRef[])
export const useRefMap = () => {
  const refs = useRefs()
  return new Map(refs.map((r) => [r.id, r]))
}

/** A rule tag. Tapping it opens the rule page with that entry highlighted. */
export function RefChip({ r }: { r?: RuleRef }) {
  if (!r) return null
  return (
    <Link className="chip rule" to={`/rules/${r.ruleNo}?focus=${r.id}`} onClick={(e) => e.stopPropagation()}>
      {r.cite}
    </Link>
  )
}
export function RefChips({ ids }: { ids: string[] }) {
  const m = useRefMap()
  return <>{ids.map((id) => <RefChip key={id} r={m.get(id)} />)}</>
}

/** The one rule picker shared by notes, clips and favorites. */
export function CitePicker({ value, onDone, onClose }: { value: string[]; onDone: (ids: string[]) => void; onClose: () => void }) {
  const refs = useRefs()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(value)
  const ql = q.toLowerCase()
  const hits = refs
    .filter((r) => !ql || `${r.cite} ${r.title} ${r.topics.join(' ')} ${r.text}`.toLowerCase().includes(ql))
    .sort((a, b) => a.ruleNo - b.ruleNo || a.cite.localeCompare(b.cite))
  return (
    <Modal onClose={onClose}>
      <div className="row">
        <h2 className="sp">Cite rule</h2>
        <button className="btn pri" onClick={() => { onDone(sel); onClose() }}>Done ({sel.length})</button>
      </div>
      <input className="f" autoFocus placeholder="Search 7-1-2, CB 5.11.1, stalling…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list" style={{ marginTop: 8 }}>
        {hits.map((r) => (
          <div key={r.id} className="item" onClick={() => setSel(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])}>
            <input type="checkbox" readOnly checked={sel.includes(r.id)} />
            <div className="sp">
              <b>{r.cite}</b> <span className="muted small">{SRC[r.source]}</span>
              <br />
              <span className="small">{r.title}</span>
            </div>
          </div>
        ))}
        {!hits.length && <p className="muted">No match. Add the citation in Rules → Library.</p>}
      </div>
    </Modal>
  )
}

export function NoteRow({ n }: { n: Note }) {
  const nav = useNavigate()
  return (
    <div className="item" onClick={() => nav(`/journal/${n.id}`)}>
      <div className="thumb">📝</div>
      <div className="sp">
        <b>{n.title}</b>
        <div className="small muted">{TEMPLATES[n.template].name} · {fmtD(n.created)}</div>
        <div><RefChips ids={n.refIds} /></div>
      </div>
    </div>
  )
}

export function ClipRow({ c, showEvent = true }: { c: Clip; showEvent?: boolean }) {
  const nav = useNavigate()
  const e = useLiveQuery(() => db.events.get(c.eventId), [c.eventId])
  return (
    <div className="item" onClick={() => nav(`/media/${c.mediaId}?t=${c.t}`)}>
      <div className="thumb">▶ {fmtT(c.t)}</div>
      <div className="sp">
        <b>{c.label}</b>
        {showEvent && <div className="small muted">{evTitle(e)}</div>}
        <div><RefChips ids={c.refIds} /></div>
      </div>
    </div>
  )
}

export const Back = ({ to, label }: { to: string; label: string }) => (
  <Link className="back" to={to} style={{ display: 'inline-block', textDecoration: 'none' }}>‹ {label}</Link>
)

export const PLACEHOLDER = 'No excerpt yet. Tap Edit and paste the text from your licensed book.'
export function Excerpt({ r, big }: { r: RuleRef; big?: boolean }) {
  return (
    <div className={r.text ? '' : 'ph'} style={{ marginTop: 6, whiteSpace: 'pre-wrap', fontSize: big ? 17 : undefined }}>
      {r.text || PLACEHOLDER}
    </div>
  )
}
