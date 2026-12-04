import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router-dom'
import { db, type Source } from '../db'
import { ClipRow, NoteRow, useRefs } from '../components/shared'

/** One search over the library (cite, title, topics, your excerpts), notes and clips. */
export default function Search() {
  const q = useSearchParams()[0].get('q') ?? ''
  const ql = q.toLowerCase()
  const has = (s?: string) => (s ?? '').toLowerCase().includes(ql)
  const refs = useRefs()
  const notes = useLiveQuery(() => db.notes.toArray(), [], [])
  const clips = useLiveQuery(() => db.clips.toArray(), [], [])
  const refById = new Map(refs.map((r) => [r.id, r]))
  const citeHit = (ids: string[]) => ids.some((i) => has(refById.get(i)?.cite))
  const rs = refs.filter((r) => has(r.cite) || has(r.title) || r.topics.some(has) || has(r.text))
  const ns = notes.filter((n) => has(n.title) || Object.values(n.fields).some(has) || citeHit(n.refIds))
  const cs = clips.filter((c) => has(c.label) || citeHit(c.refIds))
  const grp = (src: Source, label: string) => {
    const xs = rs.filter((r) => r.source === src)
    return xs.length ? (
      <>
        <h3>{label}</h3>
        <div className="card list">
          {xs.map((r) => (
            <Link key={r.id} className="item" style={{ textDecoration: 'none' }} to={`/rules/${r.ruleNo}?focus=${r.id}`}>
              <span className="chip rule">{r.cite}</span><span className="sp">{r.title}</span>
            </Link>
          ))}
        </div>
      </>
    ) : null
  }
  return (
    <>
      <h2>Results for “{q}”</h2>
      {grp('rule', 'Rules')}
      {grp('case', 'Case plays')}
      {grp('manual', 'Manual')}
      {ns.length > 0 && <><h3>Your notes</h3><div className="card list">{ns.map((n) => <NoteRow key={n.id} n={n} />)}</div></>}
      {cs.length > 0 && <><h3>Your clips</h3><div className="card list">{cs.map((c) => <ClipRow key={c.id} c={c} />)}</div></>}
      {!rs.length && !ns.length && !cs.length && <p className="muted">Nothing found.</p>}
    </>
  )
}
