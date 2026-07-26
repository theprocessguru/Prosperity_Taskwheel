import { nextActionItems } from '../lib/tree'
import type { WheelItem } from '../types'
import { STATUS_META } from '../types'
import './NextPanel.css'

interface NextPanelProps {
  items: WheelItem[]
  onJump: (item: WheelItem) => void
}

export function NextPanel({ items, onJump }: NextPanelProps) {
  const next = nextActionItems(items)

  return (
    <section className="next-panel" aria-label="What next">
      <h2>What needs doing next</h2>
      {next.length === 0 ? (
        <p className="next-empty">Nothing open — or everything is blocked.</p>
      ) : (
        <ol>
          {next.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onJump(item)}>
                <span
                  className="n-dot"
                  style={{ background: STATUS_META[item.status].color }}
                />
                <span className="n-text">
                  <span className="n-title">{item.title}</span>
                  <span className="n-meta">
                    {STATUS_META[item.status].label}
                    {item.dueDate ? ` · due ${item.dueDate}` : ''}
                    {item.owner ? ` · ${item.owner}` : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
