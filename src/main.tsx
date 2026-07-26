import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PinGate } from './components/PinGate'
import { isSessionUnlocked } from './lib/pin'
import './index.css'
import App from './App.tsx'

function Root() {
  const [unlocked, setUnlocked] = useState(() => isSessionUnlocked())

  if (!unlocked) {
    return <PinGate onUnlocked={() => setUnlocked(true)} />
  }

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
