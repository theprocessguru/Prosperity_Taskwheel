/**
 * Personal PIN gate for GitHub Pages.
 *
 * This is a privacy screen for casual visitors — not bank-level security.
 * Anyone technical can inspect the built site. Fine for “just for Steve”.
 *
 * The PIN itself is never stored in the source — only a SHA-256 hash.
 */

const SESSION_KEY = 'ptw-unlocked-v1'

/** SHA-256 of Steve’s personal access number (set once; change by re-hashing a new PIN) */
export const PIN_HASH =
  'dba22b1490d7125e80f73c399d6013a9b18920e7879fe68441e3ad3b53f0495d'

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(pin)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function verifyPin(pin: string): Promise<boolean> {
  const digits = pin.replace(/\D/g, '')
  if (!digits) return false
  const h = await hashPin(digits)
  return h === PIN_HASH
}

export function isSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function setSessionUnlocked(on: boolean) {
  try {
    if (on) sessionStorage.setItem(SESSION_KEY, '1')
    else sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* private mode */
  }
}
