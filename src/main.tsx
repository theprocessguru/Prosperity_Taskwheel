import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PinGate } from './components/PinGate'
import {
  getSessionUser,
  isSessionUnlocked,
  lockSession,
  type PinUser,
} from './lib/pin'
import './index.css'
import App from './App.tsx'

function Root() {
  const [user, setUser] = useState<PinUser | null>(() =>
    isSessionUnlocked() ? getSessionUser() : null,
  )

  if (!user) {
    return (
      <PinGate
        onUnlocked={(u) => {
          setUser(u)
        }}
      />
    )
  }

  return (
    <App
      userName={user.name}
      onLock={() => {
        lockSession()
        setUser(null)
      }}
    />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
