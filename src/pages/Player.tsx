import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { db, uid, type Clip } from '../db'
import { Back, CitePicker, Modal, RefChips } from '../components/shared'
import { evTitle, fmtT } from '../util'

/** Sample videos have no file; a simple clock stands in so timestamp tagging can be tried. */
function useSimClock(start: number) {
  const [t, setT] = useState(start)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const i = setInterval(() => setT((x) => x + 1), 1000)
    return () => clearInterval(i)
  }, [playing])
  return { t, setT, playing, setPlaying }
}

export default function Player() {
  const id = useParams().id!
  const startT = Number(useSearchParams()[0].get('t') ?? 0)
  const m = useLiveQuery(() => db.media.get(id), [id])
  const e = useLiveQuery(() => (m ? db.events.get(m.eventId) : undefined), [m?.eventId])
  const file = useLiveQuery(() => db.files.get(id), [id])
  const clips = useLiveQuery(() => db.clips.where('mediaId').equals(id).sortBy('t'), [id], [] as Clip[])
  const [url, setUrl] = useState<string>()
  const vid = useRef<HTMLVideoElement>(null)
  const sim = useSimClock(startT)
  const [draft, setDraft] = useState<Clip | null>(null)
  const [citing, setCiting] = useState(false)

  useEffect(() => {
    if (!file) return
    const u = URL.createObjectURL(file.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  const now = () => (vid.current ? vid.current.currentTime : sim.t)
  const seek = (t: number) => {
    if (vid.current) { vid.current.currentTime = t; vid.current.play() } else sim.setT(t)
  }
  const mark = () => {
    vid.current?.pause()
    sim.setPlaying(false)
    setDraft({ id: uid('k'), mediaId: id, eventId: m!.eventId, t: Math.floor(now()), label: '', refIds: [] })
  }
  const saveClip = async () => {
    await db.clips.put({ ...draft!, label: draft!.label.trim() || 'Marked moment' })
    setDraft(null)
  }
  const removeClip = async (c: Clip) => { if (confirm('Delete this clip?')) await db.clips.delete(c.id) }

  if (!m) return <Back to="/media" label="Media" />
  return (
    <>
      <Back to="/media" label="Media" />
      <h2>{m.name}</h2>
      <div className="small muted" style={{ marginBottom: 8 }}>{evTitle(e)}</div>
      {m.kind === 'photo' ? (
        url && <img src={url} style={{ width: '100%', borderRadius: 10 }} alt={m.name} />
      ) : url ? (
        <video ref={vid} src={url} controls playsInline onLoadedMetadata={(ev) => { if (startT) ev.currentTarget.currentTime = startT }} />
      ) : (
        <div className="card" style={{ background: '#111', color: '#fff', textAlign: 'center', padding: '30px 10px' }}>
          <div>🎬 Sample video (no file)</div>
          <div className="stat">{fmtT(sim.t)}</div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn sm" onClick={() => sim.setPlaying(!sim.playing)}>{sim.playing ? '❚❚ Pause' : '▶︎ Play'}</button>
            <button className="btn sm" onClick={() => sim.setT(Math.max(0, sim.t - 10))}>-10s</button>
            <button className="btn sm" onClick={() => sim.setT(sim.t + 10)}>+10s</button>
          </div>
        </div>
      )}
      {m.kind === 'video' && (
        <button className="btn acc" style={{ width: '100%', margin: '10px 0', padding: 12 }} onClick={mark}>⏱ Mark this moment</button>
      )}
      <h3>Clips</h3>
      <div className="card list">
        {clips.map((c) => (
          <div key={c.id} className="item" onClick={() => seek(c.t)}>
            <div className="thumb">{fmtT(c.t)}</div>
            <div className="sp"><b>{c.label}</b><div><RefChips ids={c.refIds} /></div></div>
            <button className="btn sm" onClick={(ev) => { ev.stopPropagation(); setDraft(c) }}>Edit</button>
            <button className="btn sm" onClick={(ev) => { ev.stopPropagation(); removeClip(c) }}>✕</button>
          </div>
        ))}
        {!clips.length && <p className="empty">No clips yet.</p>}
      </div>
      {draft && !citing && (
        <Modal onClose={() => setDraft(null)}>
          <h2>Clip at {fmtT(draft.t)}</h2>
          <label>What happened</label>
          <input className="f" autoFocus value={draft.label} placeholder="Potential stalling call" onChange={(ev) => setDraft({ ...draft, label: ev.target.value })} />
          <div style={{ marginTop: 8 }}><RefChips ids={draft.refIds} /></div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={() => setCiting(true)}>📘 Cite rule</button>
            <span className="sp" />
            <button className="btn pri" onClick={saveClip}>Save clip</button>
          </div>
        </Modal>
      )}
      {draft && citing && <CitePicker value={draft.refIds} onDone={(ids) => setDraft({ ...draft, refIds: ids })} onClose={() => setCiting(false)} />}
    </>
  )
}
