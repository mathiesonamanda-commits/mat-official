import { db, setPref, type Clip, type Event, type Media, type Note, type RuleRef } from './db'
import { addDays } from './util'

/**
 * Sample data so the app isn't empty on first launch. Citations are illustrative only;
 * the official checks numbering against the current season's books. No NFHS text.
 */
export function sampleData() {
  const r = (
    id: string, source: RuleRef['source'], cite: string, ruleNo: number, title: string, topics: string[],
  ): RuleRef => ({ id, source, cite, ruleNo, title, text: '', topics })
  const refs: RuleRef[] = [
    r('r-5-11', 'rule', '5-11-1', 5, 'Near fall: definition', ['near fall', 'back points']),
    r('c-5-11-1', 'case', 'CB 5.11.1', 5, 'Near fall situation', ['near fall']),
    r('m-nf', 'manual', 'Manual: Near fall', 5, 'Near fall mechanics & count signal', ['near fall', 'signals']),
    r('r-5-24', 'rule', '5-24', 5, 'Stalling: definition', ['stalling']),
    r('r-5-15', 'rule', '5-15', 5, 'Out of bounds (sample cite)', ['out of bounds']),
    r('m-oob', 'manual', 'Manual: Out of bounds', 5, 'Out-of-bounds signal & positioning', ['out of bounds', 'signals']),
    r('r-6-6', 'rule', '6-6', 6, 'Injury, blood & recovery time (sample cite)', ['injury', 'blood', 'recovery']),
    r('c-6-6-1', 'case', 'CB 6.6.1', 6, 'Blood time situation', ['blood']),
    r('m-inj', 'manual', 'Manual: Injury time', 6, 'Injury/blood timing mechanics', ['injury', 'blood', 'signals']),
    r('r-7-1-2', 'rule', '7-1-2', 7, 'Illegal holds (sample cite)', ['illegal holds', 'pdm']),
    r('c-7-1-2', 'case', 'CB 7.1.2', 7, 'Illegal hold vs. PDM situation', ['illegal holds', 'pdm']),
    r('r-7-2', 'rule', '7-2', 7, 'Technical violations (sample cite)', ['out of bounds', 'technical violation']),
    r('r-7-4', 'rule', '7-4', 7, 'Stalling penalties (sample cite)', ['stalling', 'penalties']),
    r('c-7-4-1', 'case', 'CB 7.4.1', 7, 'Stalling on the edge situation', ['stalling']),
    r('m-stall', 'manual', 'Manual: Stalling', 7, 'Stalling warning/call mechanics & signal', ['stalling', 'signals']),
    r('r-8-1', 'rule', '8-1', 8, 'Penalty chart (sample cite)', ['penalties']),
  ]
  const events: Event[] = [
    { id: 'e1', date: addDays(1), time: '18:00', level: 'Varsity', home: 'Central HS', away: 'Westview HS', venue: 'Central HS Main Gym', address: '100 Main St', crew: ['J. Rivera'], assigner: 'District Assigner', fee: 85, miles: 24 },
    { id: 'e2', date: addDays(4), time: '09:00', level: 'JV', home: 'JV Invitational', away: '8 teams', venue: 'Northside Field House', address: '55 North Rd', crew: ['K. Patel', 'M. Lee'], assigner: 'Tournament Director', fee: 120, miles: 41 },
    { id: 'e3', date: addDays(-2), time: '17:30', level: 'Middle School', home: 'Lincoln MS', away: 'Adams MS', venue: 'Lincoln MS Gym', address: '7 School Ln', crew: [], assigner: 'District Assigner', fee: 50, miles: 12 },
    { id: 'e4', date: addDays(-5), time: '18:00', level: 'Varsity', home: 'Eastlake HS', away: 'Central HS', venue: 'Eastlake Aux Gym', address: '300 Lake Dr', crew: ['J. Rivera'], assigner: 'District Assigner', fee: 85, miles: 30 },
    { id: 'e5', date: addDays(-9), time: '18:00', level: 'JV', home: 'Westview HS', away: 'Northside HS', venue: 'Westview Gym', address: '12 West Ave', crew: ['M. Lee'], assigner: 'District Assigner', fee: 65, miles: 18 },
  ]
  const media: Media[] = [
    { id: 'v1', eventId: 'e4', kind: 'video', name: 'Eastlake vs Central – 157 lb (sample)', hasFile: false },
    { id: 'v2', eventId: 'e5', kind: 'video', name: 'Westview vs Northside – 132 lb (sample)', hasFile: false },
  ]
  const clips: Clip[] = [
    { id: 'k1', mediaId: 'v1', eventId: 'e4', t: 134, label: 'Potential stalling call, top wrestler riding parallel', refIds: ['r-5-24', 'r-7-4'] },
    { id: 'k2', mediaId: 'v1', eventId: 'e4', t: 251, label: 'Edge-of-mat scramble, OOB timing', refIds: ['r-5-15', 'm-oob'] },
    { id: 'k3', mediaId: 'v2', eventId: 'e5', t: 88, label: 'Arm bent behind back, PDM or illegal?', refIds: ['r-7-1-2', 'c-7-1-2'] },
  ]
  const notes: Note[] = [
    { id: 'n1', eventId: 'e4', template: 'reflection', title: 'Eastlake vs Central reflection', fields: { well: 'Good pace, clear signals.', revisit: 'Late stalling call at 157. Should have warned earlier.', positioning: 'Got stuck on the far side twice.', coaches: 'Explained the OOB call calmly to Central coach.' }, refIds: ['r-5-24', 'r-7-4'], clipIds: ['k1'], created: addDays(-5) },
    { id: 'n2', eventId: 'e5', template: 'call', title: 'Arm-behind-back at 132', fields: { situation: 'Bottom wrestler arm forced up the back.', call: 'Stopped for PDM.', rule: 'Need to reread illegal-hold language.', next: 'Watch the elbow angle earlier.' }, refIds: ['r-7-1-2', 'c-7-1-2'], clipIds: ['k3'], created: addDays(-9) },
    { id: 'n3', eventId: null, template: 'goals', title: 'Season goals', fields: { goals: 'Earlier stalling warnings. Better OOB positioning. Work 3 varsity duals.', focus: 'Stalling, PDM' }, refIds: ['r-5-24'], clipIds: [], created: addDays(-30) },
  ]
  return { refs, events, media, clips, notes }
}

export async function seedIfEmpty() {
  if ((await db.refs.count()) > 0 || (await db.prefs.get('seeded'))) return
  await loadSample()
}

export async function loadSample() {
  const d = sampleData()
  await db.transaction('rw', [db.refs, db.events, db.media, db.clips, db.notes, db.prefs], async () => {
    await db.refs.bulkPut(d.refs)
    await db.events.bulkPut(d.events)
    await db.media.bulkPut(d.media)
    await db.clips.bulkPut(d.clips)
    await db.notes.bulkPut(d.notes)
    await setPref('favs', ['r-5-24', 'r-7-1-2'])
    await setPref('recent', ['r-5-11', 'r-6-6'])
    await setPref('ruleChanges', ["Add this season's rule changes here, in your own words."])
    await setPref('seeded', ['1'])
  })
}
