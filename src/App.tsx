import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Home from './pages/Home'
import Rules from './pages/Rules'
import RulePage from './pages/RulePage'
import QuickMode from './pages/QuickMode'
import Study from './pages/Study'
import Library from './pages/Library'
import Schedule from './pages/Schedule'
import EventPage from './pages/EventPage'
import Media from './pages/Media'
import Player from './pages/Player'
import Journal from './pages/Journal'
import NotePage from './pages/NotePage'
import Search from './pages/Search'

const TABS: [string, string, string][] = [
  ['/', '🏠', 'Home'],
  ['/rules', '📘', 'Rules'],
  ['/schedule', '📅', 'Schedule'],
  ['/media', '🎬', 'Media'],
  ['/journal', '📝', 'Journal'],
]

function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => setOn(navigator.onLine)
    addEventListener('online', f)
    addEventListener('offline', f)
    return () => { removeEventListener('online', f); removeEventListener('offline', f) }
  }, [])
  return on
}

export default function App() {
  const online = useOnline()
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')
  useEffect(() => { if (!loc.pathname.startsWith('/search')) setQ('') }, [loc.pathname])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  return (
    <div className="app">
      <header>
        <h1>🤼 Mat Official</h1>
        <input
          type="search"
          placeholder="Search rules, notes, clips…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            const v = e.target.value.trim()
            nav(v ? `/search?q=${encodeURIComponent(v)}` : '/', { replace: loc.pathname.startsWith('/search') })
          }}
        />
        <span className="offline">{online ? 'Online' : 'Offline ✓'}</span>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/rules/quick" element={<QuickMode />} />
          <Route path="/rules/quick/:i" element={<QuickMode />} />
          <Route path="/rules/study" element={<Study />} />
          <Route path="/rules/library" element={<Library />} />
          <Route path="/rules/:no" element={<RulePage />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/schedule/:id" element={<EventPage />} />
          <Route path="/media" element={<Media />} />
          <Route path="/media/:id" element={<Player />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/:id" element={<NotePage />} />
          <Route path="/search" element={<Search />} />
        </Routes>
      </main>
      <nav className="tabs">
        <div className="inner">
          {TABS.map(([to, ico, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
              <span className="ico">{ico}</span>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
