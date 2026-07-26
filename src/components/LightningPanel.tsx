import { useMemo, useState } from 'react'
import { countLightningLines, parseLightningList } from '../lib/lightning'
import type { ItemStatus } from '../types'
import { STATUS_OPTIONS } from '../types'
import './LightningPanel.css'

interface LightningPanelProps {
  focusTitle: string
  selectedTitle?: string
  canTargetSelected: boolean
  onCreate: (
    titles: string[],
    target: 'focus' | 'selected',
    status: ItemStatus,
  ) => void
}

/**
 * Lightning — classic TaskWheel bulk create.
 * Dump a list, get many circles in one go.
 */
export function LightningPanel({
  focusTitle,
  selectedTitle,
  canTargetSelected,
  onCreate,
}: LightningPanelProps) {
  const [text, setText] = useState('')
  const [target, setTarget] = useState<'focus' | 'selected'>('focus')
  const [status, setStatus] = useState<ItemStatus>('idea')
  const [open, setOpen] = useState(true)
  const [flash, setFlash] = useState('')

  const count = useMemo(() => countLightningLines(text), [text])
  const effectiveTarget =
    target === 'selected' && canTargetSelected ? 'selected' : 'focus'
  const targetLabel =
    effectiveTarget === 'selected' && selectedTitle
      ? selectedTitle
      : focusTitle

  function handleCreate() {
    const titles = parseLightningList(text)
    if (titles.length === 0) {
      setFlash('Add at least one line.')
      return
    }
    onCreate(titles, effectiveTarget, status)
    setFlash(`Created ${titles.length} circle${titles.length === 1 ? '' : 's'} on “${targetLabel}”.`)
    setText('')
    window.setTimeout(() => setFlash(''), 3500)
  }

  return (
    <section className={`lightning ${open ? 'is-open' : ''}`} aria-label="Lightning bulk create">
      <header className="lightning-head">
        <button
          type="button"
          className="lightning-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          <span className="lightning-bolt" aria-hidden>
            ⚡
          </span>
          <span>
            <span className="lightning-title">Lightning</span>
            <span className="lightning-sub">
              Paste a list → create many circles at once
            </span>
          </span>
          <span className="lightning-chevron">{open ? '▾' : '▸'}</span>
        </button>
      </header>

      {open && (
        <div className="lightning-body">
          <label className="lightning-label" htmlFor="lightning-list">
            One line = one circle
          </label>
          <textarea
            id="lightning-list"
            className="lightning-textarea"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              'Type or paste a list, for example:\n\nPrint partner\nLaunch event\nMembership tiers\nMagnificent 7 seats\nFunding plan'
            }
            spellCheck
          />

          <div className="lightning-options">
            <label className="lightning-field">
              <span>Land on</span>
              <select
                value={effectiveTarget}
                onChange={(e) =>
                  setTarget(e.target.value as 'focus' | 'selected')
                }
              >
                <option value="focus">This wheel — {focusTitle}</option>
                <option value="selected" disabled={!canTargetSelected}>
                  Under selected
                  {selectedTitle ? ` — ${selectedTitle}` : ' (select a circle)'}
                </option>
              </select>
            </label>
            <label className="lightning-field">
              <span>Starting status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="lightning-foot">
            <span className="lightning-count">
              {count === 0
                ? 'No lines yet'
                : `${count} circle${count === 1 ? '' : 's'} ready`}
            </span>
            <button
              type="button"
              className="lightning-go"
              disabled={count === 0}
              onClick={handleCreate}
            >
              ⚡ Create {count > 0 ? count : ''} circle
              {count === 1 ? '' : 's'}
            </button>
          </div>

          {flash && <p className="lightning-flash">{flash}</p>}
        </div>
      )}
    </section>
  )
}
