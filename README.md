# Mat Official

A phone + web app for NFHS wrestling officials: a rules reference that puts the rule, Case Book
plays and Manual mechanics on one page, plus a schedule, match media with timestamp tagging,
and a reflection journal. All of it is tied together by one shared rule tag.

## Stack

- **Installable web app (PWA)**: React 19 + TypeScript + Vite. Install it to a phone's home screen
  from the browser; the same build runs on desktop.
- **Offline first**: the app shell is precached by a service worker (`vite-plugin-pwa`), and all
  data lives on the device in IndexedDB (`dexie`). The rules library, schedule, notes and saved
  videos work with no signal.
- **Routing**: `HashRouter`, so the built `dist/` folder can be hosted from any static host or sub-path.

## Data model (`src/db.ts`)

| Table   | Holds |
|---------|-------|
| `refs`  | **RuleRef**: the shared tag. One row per rule, Case Book play or Manual entry: `source`, `cite` (e.g. `7-1-2`, `CB 5.11.1`), `ruleNo`, `title`, `topics`, and the official's own `text` excerpt. |
| `events`| Schedule entries: date, time, level, teams, venue, crew, assigner, fee, mileage. The hub that notes and media attach to. |
| `notes` | Journal entries from a template, with `refIds` (rule tags) and `clipIds` (linked video moments). |
| `media` / `files` | Video and photo metadata, and the file bytes kept on the device. |
| `clips` | A timestamp in a video with a label and `refIds`. |
| `prefs` | Favorites, recently viewed rules and this season's rule changes. |

Notes, clips and favorites all store RuleRef ids, so a rule page's **Your history** panel is a
single indexed lookup (`notes.refIds` and `clips.refIds` are multi-entry indexes).

## NFHS copyright

The app ships **no** NFHS rule book, Case Book or Manual text. The sample entries contain only
illustrative citations and titles. Officials paste excerpts from their own licensed copy into each
entry (Rules → Library), one at a time or by CSV import:

```
source,cite,ruleNo,title,text,topics
rule,7-1-2,7,Illegal holds,"your excerpt…",illegal holds;pdm
```

Match video shows minors, so media never leaves the device.

## Develop

```
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build (service worker active)
```

## Roadmap

1. ✅ Rules, Schedule, Journal and rule tags; Home and Media with on-device video and timestamp tags.
2. Hosting so the app can be installed on a phone; voice memos; signal photos/clips in Quick Mode.
3. Optional account and cloud sync between phone and computer (private, opt-in); assigning-platform import.
