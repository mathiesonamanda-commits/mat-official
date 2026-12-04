import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { db, getPref, SRC, toggleFav, touchRecent, type RuleRef, type Source } from '../db'
import { Back, ClipRow, Excerpt, NoteRow } from '../components/shared'
import RefEditor from '../components/RefEditor'

export default function RulePage() {
  const no = Number(useParams().no)
  const focus = useSearchParams()[0].get('focus')
  const rs = useLiveQuery(() => db.refs.where('ruleNo').equals(no).sortBy('cite'), [no], [] as RuleRef[])
  const ids = rs.map((r) => r.id)
  const notes = useLiveQuery(() => (ids.length ? db.notes.where('refIds').anyOf(ids).distinct().toArray() : []), [ids.join()], [])
  const clips = useLiveQuery(() => (ids.length ? db.clips.where('refIds').anyOf(ids).distinct().toArray() : []), [ids.join()], [])
  const favs = useLiveQuery(() => getPref('favs'), [], [] as string[])
  const [edit, setEdit] = useState<RuleRef | 'new' | null>(null)

  useEffect(() => {
    if (focus) {
      touchRecent(focus)
      setTimeout(() => document.getElementById(focus)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
    }
  }, [focus])

  const section = (src: Source) => {
    const xs = rs.filter((r) => r.source === src)
    return (
      <>
        <h3>{SRC[src]}</h3>
        {xs.map((r) => (
          <div key={r.id} id={r.id} className={`card src ${src}`} style={focus === r.id ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : undefined}>
            <div className="row">
              <b>{r.cite}</b>
              <span className="sp">{r.title}</span>
              <button className="btn sm" aria-label="Favorite" onClick={() => toggleFav(r.id)}>{favs.includes(r.id) ? '★' : '☆'}</button>
              <button className="btn sm" onClick={() => setEdit(r)}>Edit</button>
            </div>
            <Excerpt r={r} />
          </div>
        ))}
        {!xs.length && <p className="empty">None entered.</p>}
      </>
    )
  }

  return (
    <>
      <Back to="/rules" label="Rules" />
      <h2>Rule {no}</h2>
      <div className="row">{[...new Set(rs.flatMap((r) => r.topics))].map((t) => <span key={t} className="chip">{t}</span>)}</div>
      {section('rule')}
      {section('case')}
      {section('manual')}
      <div className="card hl" style={{ marginTop: 16 }}>
        <b>Your history</b> <span className="muted small">notes and clips you've tagged to Rule {no}</span>
        <div className="list">
          {notes.map((n) => <NoteRow key={n.id} n={n} />)}
          {clips.map((c) => <ClipRow key={c.id} c={c} />)}
          {!notes.length && !clips.length && <p className="empty">Nothing tagged yet.</p>}
        </div>
      </div>
      <button className="btn" onClick={() => setEdit('new')}>+ Add rule, case play or manual entry to Rule {no}</button>
      {edit && <RefEditor initial={edit === 'new' ? undefined : edit} ruleNo={no} onClose={() => setEdit(null)} />}
    </>
  )
}
