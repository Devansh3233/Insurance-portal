import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { isShownInsideFrame, showFrameWarning } from './lib/frameGuard'

const root = document.getElementById('root')!

// Never run inside another website's frame (see lib/frameGuard.ts).
if (isShownInsideFrame()) {
  showFrameWarning(root)
} else {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
