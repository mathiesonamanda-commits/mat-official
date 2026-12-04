import { useState } from 'react'
import { db, SRC, uid, type RuleRef, type Source } from '../db'
import { Back, useRefs } from '../components/shared'
import RefEditor from '../components/RefEditor'
import { loadSample } from '../seed'
import { parseCSV } from '../util'

const download = (name: string, data: Blob) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = name
  a.click()
}

export default function Library() {
  const refs = useRefs()
  const [edit, setEdit] = useState<RuleRef | 'new' | null>(null)
  const [csv, setCsv] = useState('')
  const [msg, setMsg] = useState('')

  const importCSV = async () => {
    let n = 0
    for (const [src, cite, no, title, text, topics] of parseCSV(csv)) {
      const s = src?.trim() as Source
      if (!cite?.trim() || !SRC[s]) continue
      const existing = refs.find((x) => x.cite === cite.trim())
      await db.refs.put({
        ...existing,
        id: existing?.id ?? uid('x'),
        source: s,
        cite: cite.trim(),
        ruleNo: +no || 0,
        title: title ?? '',
        text: text ?? '',
        topics: (topics ?? '').split(';').map((t) => t.trim().toLowerCase()).filter(Boolean),
      })
      n++
    }
    setMsg(`Imported ${n} entries.`)
    if (n) setCsv('')
  }

  const exportJSON = async () => {
    const data = {
      refs: await db.refs.toArray(), events: await db.events.toArray(), notes: await db.notes.toArray(),
      media: await db.media.toArray(), clips: await db.clips.toArray(), prefs: await db.prefs.toArray(),
    }
    download('mat-official-backup.json', new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  }
  const importJSON = async (f?: File) => {
    if (!f) return
    const d = JSON.parse(await f.text())
    await db.transaction('rw', [db.refs, db.events, db.notes, db.media, db.clips, db.prefs], async () => {
      for (const k of ['refs', 'events', 'notes', 'media', 'clips', 'prefs'] as const) if (Array.isArray(d[k])) await (db.table(k)).bulkPut(d[k])
    })
    setMsg('Backup restored. Video files are not part of the backup.')
  }
  const reset = async () => {
    if (!confirm('Erase everything on this device and load the sample data?')) return
    await Promise.all([db.refs, db.events, db.notes, db.media, db.files, db.clips, db.prefs].map((t) => t.clear()))
    await loadSample()
    setMsg('Sample data loaded.')
  }

  return (
    <>
      <Back to="/rules" label="Rules" />
      <h2>Library &amp; import</h2>
      <div className="card">
        <b>Add one entry</b>
        <p className="small muted">Copy a passage from your smart book in Chrome and paste it into a new entry.</p>
        <button className="btn pri" onClick={() => setEdit('new')}>+ New entry</button>
      </div>
      <div className="card">
        <b>Bulk import (CSV)</b>
        <p className="small muted">
          Columns: source (rule, case or manual), citation, rule number, title, excerpt, topics (separated by semicolons).
          One row per entry. A row with a citation you already have updates that entry.
        </p>
        <textarea className="f" placeholder={'rule,7-1-2,7,Illegal holds,"your excerpt…",illegal holds;pdm'} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn pri" onClick={importCSV}>Import</button>
          <label className="btn">Load .csv file<input type="file" accept=".csv,text/csv" hidden onChange={async (e) => setCsv(await e.target.files![0].text())} /></label>
        </div>
      </div>
      <div className="card">
        <b>Backup</b>
        <p className="small muted">Everything lives on this device. Export a backup to move it to another device.</p>
        <div className="row">
          <button className="btn" onClick={exportJSON}>Export backup</button>
          <label className="btn">Restore backup<input type="file" accept=".json" hidden onChange={(e) => importJSON(e.target.files?.[0])} /></label>
          <button className="btn" onClick={reset}>Reset to sample data</button>
        </div>
      </div>
      {msg && <div className="banner">{msg}</div>}
      <div className="card">
        <b>All entries ({refs.length})</b>
        <div className="list">
          {[...refs].sort((a, b) => a.ruleNo - b.ruleNo || a.cite.localeCompare(b.cite)).map((r) => (
            <div key={r.id} className="item" onClick={() => setEdit(r)}>
              <span className="chip rule">{r.cite}</span>
              <span className="sp small">{r.title}</span>
              <span className={`small ${r.text ? '' : 'muted'}`}>{r.text ? '✓ excerpt' : 'no excerpt'}</span>
            </div>
          ))}
        </div>
      </div>
      {edit && <RefEditor initial={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  )
}
