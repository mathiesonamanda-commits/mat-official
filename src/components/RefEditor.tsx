import { useState } from 'react'
import { db, SRC, uid, type RuleRef, type Source } from '../db'
import { Modal } from './shared'

/** Add or edit one library entry. The excerpt is the official's own, from their licensed copy. */
export default function RefEditor({ initial, ruleNo, onClose, onSaved }: { initial?: RuleRef; ruleNo?: number; onClose: () => void; onSaved?: (r: RuleRef) => void }) {
  const [r, setR] = useState<RuleRef>(
    initial ?? { id: uid('x'), source: 'rule', cite: '', ruleNo: ruleNo ?? 1, title: '', text: '', topics: [] },
  )
  const [topics, setTopics] = useState(r.topics.join(', '))
  const set = (p: Partial<RuleRef>) => setR({ ...r, ...p })
  const save = async () => {
    if (!r.cite.trim()) return alert('A citation is needed, such as 7-1-2 or CB 5.11.1.')
    const out = { ...r, cite: r.cite.trim(), topics: topics.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) }
    await db.refs.put(out)
    onSaved?.(out)
    onClose()
  }
  const remove = async () => {
    if (!confirm(`Delete ${r.cite}? Notes and clips keep their other tags.`)) return
    await db.refs.delete(r.id)
    onClose()
  }
  return (
    <Modal onClose={onClose}>
      <h2>{initial ? `Edit ${initial.cite}` : 'New entry'}</h2>
      <label>Source</label>
      <select className="f" value={r.source} onChange={(e) => set({ source: e.target.value as Source })}>
        {Object.entries(SRC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <div className="row">
        <div className="sp">
          <label>Citation</label>
          <input className="f" value={r.cite} placeholder="7-1-2 or CB 5.11.1" onChange={(e) => set({ cite: e.target.value })} />
        </div>
        <div style={{ width: 90 }}>
          <label>Rule #</label>
          <input className="f" type="number" value={r.ruleNo} onChange={(e) => set({ ruleNo: +e.target.value || 0 })} />
        </div>
      </div>
      <label>Title</label>
      <input className="f" value={r.title} onChange={(e) => set({ title: e.target.value })} />
      <label>Your excerpt (from your licensed copy)</label>
      <textarea className="f" style={{ minHeight: 140 }} value={r.text} onChange={(e) => set({ text: e.target.value })} />
      <label>Topics (comma separated; these drive Quick Mode and Patterns)</label>
      <input className="f" value={topics} onChange={(e) => setTopics(e.target.value)} />
      {r.source === 'case' && (
        <>
          <label>Quiz question (feeds Study Mode)</label>
          <input className="f" value={r.quizQ ?? ''} onChange={(e) => set({ quizQ: e.target.value })} />
          <label>Quiz answer</label>
          <input className="f" value={r.quizA ?? ''} onChange={(e) => set({ quizA: e.target.value })} />
        </>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn pri" onClick={save}>Save</button>
        <button className="btn" onClick={onClose}>Cancel</button>
        <span className="sp" />
        {initial && <button className="btn" style={{ color: 'var(--warn)' }} onClick={remove}>Delete</button>}
      </div>
    </Modal>
  )
}
