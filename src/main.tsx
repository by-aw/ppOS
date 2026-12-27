import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registerAppUpdates } from './pwa/register'

registerAppUpdates()

async function boot() {
  let Agentation: ComponentType<{ timelineDefaultOpen?: boolean }> | null = null
  if (import.meta.env.DEV) {
    // Agentation fork with animation timeline (PolyForm Shield 1.0.0, see src/dev/agentation/LICENSE + NOTICE)
    const m = await import('./dev/agentation/index.mjs')
    m.installClock()
    Agentation = m.Agentation
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
      {Agentation && <Agentation timelineDefaultOpen />}
    </StrictMode>,
  )
}
boot()
