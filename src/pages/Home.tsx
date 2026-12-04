import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { db, getPref, SRC, type Event } from '../db'
import { RefChips, useRefs } from '../components/shared'
import { QuizCard } from './Study'
import { newNote } from './Journal'
import { directionsUrl, evTitle, fmtD, fmtTime, todayIso } from '../util'

export default function Home() {
  const nav = useNavigate()
  const today = todayIso()
  const events = useLiveQuery(() => db.events.orderBy('date').toArray(), [], [] as Event[])
  const notedEvents = useLiveQuery(async () => new Set((await db.notes.toArray()).map((n) => n.eventId)), [], new Set<string | null>())
  const favs = useLiveQuery(() => getPref('favs'), [], [] as string[])
  const recent = useLiveQuery(() => getPref('recent'), [], [] as string[])
  const refs = useRefs()

  const next = events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
  const need = events.filter((e) => e.date < today && !notedEvents.has(e.id)).reverse().slice(0, 5)
  const d = new Date()
  const rod = refs.length ? [...refs].sort((a, b) => a.id.localeCompare(b.id))[(d.getDate() + d.getMonth() * 31) % refs.length] : undefined

  return (
    <>
      <h2>Home</h2>
      {next ? (
        <div className="card hl">
          <div className="small muted">YOUR NEXT ASSIGNMENT</div>
          <h2 style={{ margin: '4px 0' }}>{evTitle(next)}</h2>
          <div>{fmtD(next.date)} · {fmtTime(next.time)} · {next.level}</div>
          <div>{next.venue}</div>
          <div className="small muted">Crew: {next.crew.join(', ') || 'Solo'}</div>
          <div className="row" style={{ marginTop: 10 }}>
            <a className="btn acc" target="_blank" rel="noreferrer" href={directionsUrl(next)}>Directions</a>
            <Link className="btn" to={`/schedule/${next.id}`}>Details</Link>
          </div>
        </div>
      ) : (
        <div className="card"><b>No upcoming assignments.</b> <Link to="/schedule">Add one</Link></div>
      )}
      <div className="card">
        <b>Needs reflection</b>
        <div className="list">
          {need.map((e) => (
            <div key={e.id} className="item" onClick={async () => nav(`/journal/${await newNote(e.id, 'reflection')}?edit=1`)}>
              <div className="sp">{evTitle(e)}<div className="small muted">{fmtD(e.date)} · {e.level}</div></div>
              <span className="btn sm">Reflect</span>
            </div>
          ))}
          {!need.length && <p className="empty">All caught up.</p>}
        </div>
      </div>
      <div className="card">
        <b>Recent &amp; favorite rules</b>
        <div style={{ marginTop: 6 }}>⭐ {favs.length ? <RefChips ids={favs} /> : <span className="muted small">Star a rule to pin it here.</span>}</div>
        <div>🕘 <RefChips ids={recent} /></div>
      </div>
      {rod && (
        <div className="card">
          <b>Rule of the day</b>
          <div className="small muted">{rod.source === 'manual' ? rod.cite : `${SRC[rod.source]} ${rod.cite}`}</div>
          <div>{rod.title}</div>
          <Link className="btn sm" style={{ display: 'inline-block', marginTop: 8 }} to={`/rules/${rod.ruleNo}?focus=${rod.id}`}>Open</Link>
        </div>
      )}
      <QuizCard refs={refs} />
    </>
  )
}
