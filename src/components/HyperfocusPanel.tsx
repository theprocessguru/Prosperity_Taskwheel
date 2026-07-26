import { hyperfocusSuggestions, itemProgress } from '../lib/tree'
import type { WheelItem } from '../types'
import { HYPERFOCUS_MAX, STATUS_META } from '../types'
import './HyperfocusPanel.css'

interface HyperfocusPanelProps {
  items: WheelItem[]
  pinnedIds: string[]
  onJump: (item: WheelItem) => void
  onTogglePin: (id: string) => void
  onAdvance: (id: string) => void
  onClear: () => void
  onAutoFill: () => void
}

/**
 * Classic TaskWheel Hyperfocus — today’s top three.
 * Pin manually or auto-fill from ranked “what next”.
 */
export function HyperfocusPanel({
  items,
  pinnedIds,
  onJump,
  onTogglePin,
  onAdvance,
  onClear,
  onAutoFill,
}: HyperfocusPanelProps) {
  const pinned = pinnedIds
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is WheelItem => !!i)

  const suggestions = hyperfocusSuggestions(items, pinnedIds, HYPERFOCUS_MAX)

  // Show 3 slots: pinned first, then empty
  const slots: (WheelItem | null)[] = [...pinned]
  while (slots.length < HYPERFOCUS_MAX) slots.push(null)

  return (
    <section className="hyper" aria-label="Hyperfocus — top three">
      <div className="hyper-head">
        <div>
          <h2>Hyperfocus</h2>
          <p className="hyper-sub">Today’s top {HYPERFOCUS_MAX} — classic TaskWheel focus</p>
        </div>
        <div className="hyper-actions">
          <button
            type="button"
            className="hyper-btn"
            onClick={onAutoFill}
            title="Fill empty slots from what needs doing next"
          >
            Auto-fill
          </button>
          {pinnedIds.length > 0 && (
            <button type="button" className="hyper-btn ghost" onClick={onClear}>
              Clear
            </button>
          )}
        </div>
      </div>

      <ol className="hyper-slots">
        {slots.map((item, index) => (
          <li key={item?.id ?? `empty-${index}`} className={item ? 'filled' : 'empty'}>
            <span className="hyper-num">{index + 1}</span>
            {item ? (
              <div className="hyper-card">
                <button
                  type="button"
                  className="hyper-main"
                  onClick={() => onJump(item)}
                >
                  <span
                    className="hyper-dot"
                    style={{ background: STATUS_META[item.status].color }}
                  />
                  <span className="hyper-text">
                    <span className="hyper-title">{item.title}</span>
                    <span className="hyper-meta">
                      {STATUS_META[item.status].label}
                      {' · '}
                      {itemProgress(items, item.id).percent}%
                      {item.dueDate ? ` · due ${item.dueDate}` : ''}
                    </span>
                  </span>
                </button>
                <div className="hyper-card-actions">
                  <button
                    type="button"
                    className="hyper-btn sm primary"
                    onClick={() => onAdvance(item.id)}
                    disabled={item.status === 'complete'}
                    title="Advance status one step"
                  >
                    Advance
                  </button>
                  <button
                    type="button"
                    className="hyper-btn sm ghost"
                    onClick={() => onTogglePin(item.id)}
                    title="Remove from Hyperfocus"
                  >
                    Unpin
                  </button>
                </div>
              </div>
            ) : (
              <div className="hyper-empty-slot">
                <span>Empty — pin a circle or Auto-fill</span>
                {suggestions[index] && !pinnedIds.includes(suggestions[index].id) && (
                  <button
                    type="button"
                    className="hyper-btn sm"
                    onClick={() => onTogglePin(suggestions[index].id)}
                  >
                    Pin “{suggestions[index].title}”
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
