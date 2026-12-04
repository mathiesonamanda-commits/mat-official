import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getPref, setPref, type RuleRef } from '../db'
import { Back, PLACEHOLDER, useRefs } from '../components/shared'

export function pickQuiz(refs: RuleRef[], seed = new Date().getDate()) {
  const qs = refs.filter((r) => r.source === 'case' && r.quizQ)
  if (!qs.length) return null
  const r = qs[seed % qs.length]
  return { q: r.quizQ!, a: `${r.quizA ?? ''} (${r.cite})` }
}

export function QuizCard({ refs, seed }: { refs: RuleRef[]; seed?: number }) {
  const [show, setShow] = useState(false)
  const qz = pickQuiz(refs, seed)
  if (!qz)
    return (
      <div className="card">
        <b>Quick quiz</b>
        <p className="small muted">Quizzes are built from Case Book plays you've entered. Open a Case Book entry, tap Edit, and fill in the quiz question and answer.</p>
      </div>
    )
  return (
    <div className="card">
      <b>Quick quiz</b>
      <p>{qz.q}</p>
      {show ? <div className="src case">{qz.a}</div> : <button className="btn sm" onClick={() => setShow(true)}>Show answer</button>}
    </div>
  )
}

export default function Study() {
  const refs = useRefs()
  const [mode, setMode] = useState<'cards' | 'quiz' | 'changes'>('cards')
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [seed, setSeed] = useState(0)
  const [draft, setDraft] = useState('')
  const changes = useLiveQuery(() => getPref('ruleChanges'), [], [] as string[])
  const cases = refs.filter((r) => r.source === 'case')
  const c = cases.length ? cases[((i % cases.length) + cases.length) % cases.length] : undefined
  const step = (d: number) => { setI(i + d); setFlip(false) }

  return (
    <>
      <Back to="/rules" label="Rules" />
      <h2>🧠 Study Mode</h2>
      <div className="seg">
        {([['cards', 'Flashcards'], ['quiz', 'Scenario quiz'], ['changes', 'Rule changes']] as const).map(([k, l]) => (
          <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>
        ))}
      </div>
      {mode === 'cards' &&
        (c ? (
          <>
            <div className="card flash" onClick={() => setFlip(!flip)}>
              {flip ? (
                <div><div className="small muted">{c.cite}</div><div style={{ whiteSpace: 'pre-wrap' }}>{c.text || PLACEHOLDER}</div></div>
              ) : (
                <div><div className="small muted">Case Book · tap to flip</div><b>{c.title}</b></div>
              )}
            </div>
            <div className="row">
              <button className="btn" onClick={() => step(-1)}>‹ Prev</button>
              <span className="sp muted small" style={{ textAlign: 'center' }}>{((i % cases.length) + cases.length) % cases.length + 1} / {cases.length}</span>
              <button className="btn" onClick={() => step(1)}>Next ›</button>
            </div>
          </>
        ) : <p className="muted">Add Case Book entries to build flashcards.</p>)}
      {mode === 'quiz' && (
        <>
          <QuizCard key={seed} refs={refs} seed={seed} />
          <button className="btn" onClick={() => setSeed(seed + 1)}>Next question</button>
        </>
      )}
      {mode === 'changes' && (
        <div className="card">
          <b>This season's rule changes</b>
          <div className="list">
            {changes.map((x, k) => (
              <div key={k} className="item">
                <span className="sp">{x}</span>
                <button className="btn sm" onClick={() => setPref('ruleChanges', changes.filter((_, j) => j !== k))}>✕</button>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <input className="f sp" placeholder="Add a change in your own words" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn pri" onClick={() => { if (draft.trim()) { setPref('ruleChanges', [...changes, draft.trim()]); setDraft('') } }}>Add</button>
          </div>
        </div>
      )}
    </>
  )
}
