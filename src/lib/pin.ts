/**
 * Personal PIN gate for GitHub Pages.
 *
 * Privacy screen for casual visitors — not bank-level security.
 * PINs are never stored in the source — only SHA-256 hashes.
 */

const SESSION_KEY = 'ptw-unlocked-v1'
const SESSION_USER_KEY = 'ptw-user-v1'

export interface PinUser {
  id: string
  name: string
  /** SHA-256 hex of the access number */
  pinHash: string
}

/**
 * Authorised users. Add a person by hashing their number:
 *   echo -n 'THEIR_NUMBER' | shasum -a 256
 */
export const PIN_USERS: PinUser[] = [
  {
    id: 'steve',
    name: 'Steve',
    pinHash:
      'dba22b1490d7125e80f73c399d6013a9b18920e7879fe68441e3ad3b53f0495d',
  },
  {
    id: 'ayesha',
    name: 'Ayesha',
    pinHash:
      'b4cfb7e499057514248c8e819c365c5e5fc7a8cefdc9ee4326665130fbc9e017',
  },
]

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(pin)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Returns the matched user, or null if the number is wrong. */
export async function verifyPin(pin: string): Promise<PinUser | null> {
  const digits = pin.replace(/\D/g, '')
  if (!digits) return null
  const h = await hashPin(digits)
  return PIN_USERS.find((u) => u.pinHash === h) ?? null
}

export function isSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function getSessionUser(): PinUser | null {
  try {
    const id = sessionStorage.getItem(SESSION_USER_KEY)
    if (!id) return null
    return PIN_USERS.find((u) => u.id === id) ?? null
  } catch {
    return null
  }
}

export function setSessionUnlocked(user: PinUser | null) {
  try {
    if (user) {
      sessionStorage.setItem(SESSION_KEY, '1')
      sessionStorage.setItem(SESSION_USER_KEY, user.id)
    } else {
      sessionStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_USER_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function lockSession() {
  setSessionUnlocked(null)
}
