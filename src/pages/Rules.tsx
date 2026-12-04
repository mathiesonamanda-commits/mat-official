import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../db'
import { useRefs } from '../components/shared'

export default function Rules() {
  const nav = useNavigate()
  const refs = useRefs()
  const notes = useLiveQuery(() => db.notes.toArray(), [], [])
  const clips = useLiveQuery(() => db.clips.toArray(), [], [])
  const nos = [...new Set(refs.map((r) => r.ruleNo))].sort((a, b) => a - b)
  return (
    <>
      <h2>Rules</h2>
      <div className="banner">
        NFHS text is copyrighted, so the app ships with no book text. Each entry holds your citation plus an excerpt you
        enter or import from your own licensed copy. Sample rule numbers are illustrative; check them against this
        season's books.
      </div>
      <div className="grid" style={{ marginBottom: 14 }}>
        <button className="big" onClick={() => nav('/rules/quick')}>⚡ Mat-side<br />Quick Mode</button>
        <button className="big" style={{ background: '#3b82c4' }} onClick={() => nav('/rules/study')}>🧠 Study Mode</button>
        <button className="big" style={{ background: 'var(--ok)' }} onClick={() => nav('/rules/library')}>📥 Library &amp;<br />import</button>
      </div>
      <h3>By rule number</h3>
      <div className="card list">
        {nos.map((no) => {
          const rs = refs.filter((r) => r.ruleNo === no)
          const ids = new Set(rs.map((r) => r.id))
          const hist = notes.filter((n) => n.refIds.some((i) => ids.has(i))).length + clips.filter((c) => c.refIds.some((i) => ids.has(i))).length
          const count = (s: string) => rs.filter((r) => r.source === s).length
          return (
            <div key={no} className="item" onClick={() => nav(`/rules/${no}`)}>
              <div className="thumb">{no}</div>
              <div className="sp">
                <b>Rule {no}</b>
                <div className="small muted">{count('rule')} rule · {count('case')} case · {count('manual')} manual</div>
              </div>
              <span className="small muted">{hist} in your history</span>
            </div>
          )
        })}
        {!nos.length && <p className="empty">No entries yet. Add some in Library &amp; import.</p>}
      </div>
    </>
  )
}
