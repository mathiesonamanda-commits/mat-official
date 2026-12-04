import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { seedIfEmpty } from './seed'

// Ask the browser not to evict our IndexedDB data under storage pressure.
navigator.storage?.persist?.()

seedIfEmpty().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </StrictMode>,
  ),
)
