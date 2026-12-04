import Dexie, { type EntityTable } from 'dexie'

/**
 * Data model. The RuleRef is the shared tag: notes, clips and favorites all store
 * RuleRef ids, which is what makes a rule page's "Your history" panel a single lookup.
 *
 * Copyright: the app ships NO NFHS rule, case book or manual text. A RuleRef holds a
 * citation and title, plus an excerpt the official enters or imports from their own
 * licensed copy (`text`, empty until they do).
 */
export type Source = 'rule' | 'case' | 'manual'

export interface RuleRef {
  id: string
  source: Source
  cite: string // "7-1-2", "CB 5.11.1", "Manual: Stalling"
  ruleNo: number // groups the three sources onto one rule page
  title: string
  text: string // official's own excerpt; '' = not entered yet
  topics: string[] // drives Quick Mode buttons and journal patterns
  quizQ?: string
  quizA?: string
}

export type Level = 'Varsity' | 'JV' | 'Middle School' | 'Youth' | 'Tournament'

export interface Event {
  id: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  level: Level
  home: string
  away: string
  venue: string
  address: string
  crew: string[]
  assigner: string
  fee: number
  miles: number
}

export type TemplateKey = 'reflection' | 'call' | 'goals'

export interface Note {
  id: string
  eventId: string | null
  template: TemplateKey
  title: string
  fields: Record<string, string>
  refIds: string[]
  clipIds: string[]
  created: string // YYYY-MM-DD
}

export interface Media {
  id: string
  eventId: string
  kind: 'video' | 'photo'
  name: string
  hasFile: boolean // false for sample data
}

/** The file bytes, kept apart from Media so lists stay fast. Stays on the device. */
export interface MediaFile {
  id: string // same as Media.id
  blob: Blob
}

export interface Clip {
  id: string
  mediaId: string
  eventId: string
  t: number // seconds
  label: string
  refIds: string[]
}

export interface Pref {
  key: string // 'favs' | 'recent' | 'ruleChanges'
  value: string[]
}

export const db = new Dexie('mat-official') as Dexie & {
  refs: EntityTable<RuleRef, 'id'>
  events: EntityTable<Event, 'id'>
  notes: EntityTable<Note, 'id'>
  media: EntityTable<Media, 'id'>
  files: EntityTable<MediaFile, 'id'>
  clips: EntityTable<Clip, 'id'>
  prefs: EntityTable<Pref, 'key'>
}

db.version(1).stores({
  refs: 'id, ruleNo, source, cite, *topics',
  events: 'id, date, level',
  notes: 'id, eventId, template, created, *refIds',
  media: 'id, eventId',
  files: 'id',
  clips: 'id, mediaId, eventId, *refIds',
  prefs: 'key',
})

export const uid = (p: string) => p + crypto.randomUUID().slice(0, 8)

export const TEMPLATES: Record<TemplateKey, { name: string; fields: [string, string][] }> = {
  reflection: {
    name: 'Post-match reflection',
    fields: [
      ['well', 'What went well'],
      ['revisit', "Calls I'd revisit"],
      ['positioning', 'Positioning'],
      ['coaches', 'Communication with coaches'],
    ],
  },
  call: {
    name: 'Single-call breakdown',
    fields: [
      ['situation', 'Situation'],
      ['call', 'What I called'],
      ['rule', 'What the rule/case says'],
      ['next', 'Next time'],
    ],
  },
  goals: { name: 'Pre-season goals', fields: [['goals', 'Goals'], ['focus', 'Rules to focus on']] },
}

export const SRC: Record<Source, string> = { rule: 'Rule', case: 'Case Book', manual: 'Manual' }

export async function getPref(key: string): Promise<string[]> {
  return (await db.prefs.get(key))?.value ?? []
}
export async function setPref(key: string, value: string[]) {
  await db.prefs.put({ key, value })
}
export async function toggleFav(id: string) {
  const f = await getPref('favs')
  await setPref('favs', f.includes(id) ? f.filter((x) => x !== id) : [...f, id])
}
export async function touchRecent(id: string) {
  const r = await getPref('recent')
  await setPref('recent', [id, ...r.filter((x) => x !== id)].slice(0, 8))
}
