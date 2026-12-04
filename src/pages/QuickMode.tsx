import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SRC, type Source } from '../db'
import { Back, Excerpt, useRefs } from '../components/shared'
import { fmtT } from '../util'

export const QUICK: [string, string[]][] = [
  ['Stalling', ['stalling']],
  ['PDM vs. illegal holds', ['pdm', 'illegal holds']],
  ['Injury, blood & recovery', ['injury', 'blood', 'recovery']],
  ['Out of bounds', ['out of bounds']],
  ['Penalty progressions', ['penalties', 'technical violation']],
  ['Signals', ['signals']],
]

function Timer() {
  const [left, setLeft] = useState(0)
  const t = useRef<number | undefined>(undefined)
  const start = (s: number) => {
    clearInterval(t.current)
    setLeft(s)
    if (!s) return
    const end = Date.now() + s * 1000
    t.current = window.setInterval(() => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(l)
      if (!l) { clearInterval(t.current); navigator.vibrate?.([300, 100, 300]) }
    }, 250)
  }
  useEffect(() => () => clearInterval(t.current), [])
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <b>Injury / blood / recovery clock</b>
      <div className="row" style={{ marginTop: 6 }}>
        <span className="stat">{fmtT(left)}</span>
        <span className="sp" />
        <button className="btn pri" onClick={() => start(90)}>Injury 1:30</button>
        <button className="btn pri" onClick={() => start(300)}>Blood 5:00</button>
        <button className="btn pri" onClick={() => start(120)}>Recovery 2:00</button>
        <button className="btn" onClick={() => start(0)}>Stop</button>
      </div>
      <p className="small muted">These durations are starting defaults. Confirm them against your current rule book.</p>
    </div>
  )
}

export default function QuickMode() {
  const { i } = useParams()
  const nav = useNavigate()
  const refs = useRefs()
  if (i == null)
    return (
      <>
        <Back to="/rules" label="Rules" />
        <h2>⚡ Mat-side Quick Mode</h2>
        <div className="grid">
          {QUICK.map(([l], k) => (
            <button key={l} className="big" style={{ minHeight: 110, fontSize: 18 }} onClick={() => nav(`/rules/quick/${k}`)}>{l}</button>
          ))}
        </div>
        <Timer />
      </>
    )
  const [label, topics] = QUICK[+i]
  const rs = refs.filter((r) => r.topics.some((t) => topics.includes(t)))
  return (
    <>
      <Back to="/rules/quick" label="Quick Mode" />
      <h2>{label}</h2>
      {(['rule', 'case', 'manual'] as Source[]).flatMap((s) =>
        rs.filter((r) => r.source === s).map((r) => (
          <div key={r.id} className={`card src ${s}`}>
            <div className="row"><b>{r.cite}</b><span className="small muted">{SRC[s]}</span></div>
            <div>{r.title}</div>
            <Excerpt r={r} big />
          </div>
        )),
      )}
      {!rs.length && <p className="empty">No entries carry these topics yet. Add the topic to an entry in the Library.</p>}
    </>
  )
}
