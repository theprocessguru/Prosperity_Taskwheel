import { useState } from 'react'
import { setSessionUnlocked, verifyPin } from '../lib/pin'
import './PinGate.css'

interface PinGateProps {
  onUnlocked: () => void
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'] as const

/**
 * Number keypad lock — personal access for Steve on the public site.
 */
export function PinGate({ onUnlocked }: PinGateProps) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function press(key: string) {
    setError('')
    if (key === '⌫') {
      setPin((p) => p.slice(0, -1))
      return
    }
    if (key === '') return
    setPin((p) => (p.length >= 16 ? p : p + key))
  }

  async function submit() {
    if (busy || !pin) return
    setBusy(true)
    setError('')
    try {
      const ok = await verifyPin(pin)
      if (ok) {
        setSessionUnlocked(true)
        onUnlocked()
      } else {
        setError('That number doesn’t match. Try again.')
        setPin('')
      }
    } catch {
      setError('Could not check the number. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pin-gate">
      <div className="pin-card">
        <span className="pin-logo" aria-hidden />
        <p className="pin-kicker">Prosperity TaskWheel</p>
        <h1>Personal access</h1>
        <p className="pin-hint">Enter your security number on the keypad.</p>

        <div className="pin-display" aria-live="polite">
          {pin.length === 0 ? (
            <span className="pin-placeholder">••••••••</span>
          ) : (
            <span className="pin-dots">{'●'.repeat(pin.length)}</span>
          )}
        </div>

        {error && <p className="pin-error">{error}</p>}

        <div className="pin-pad" role="group" aria-label="Number keypad">
          {KEYS.map((key, i) =>
            key === '' ? (
              <span key={`e-${i}`} className="pin-key spacer" />
            ) : (
              <button
                key={key + i}
                type="button"
                className={`pin-key ${key === '⌫' ? 'back' : ''}`}
                onClick={() => press(key)}
                disabled={busy}
              >
                {key}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="pin-enter"
          onClick={submit}
          disabled={busy || pin.length === 0}
        >
          {busy ? 'Checking…' : 'Unlock'}
        </button>

        <p className="pin-foot">
          For Steve only · keeps casual visitors out · not bank-level encryption
        </p>
      </div>
    </div>
  )
}
