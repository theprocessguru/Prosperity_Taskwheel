import { useState } from 'react'
import type { WheelItem } from '../types'
import { STATUS_META } from '../types'
import './NextPanel.css'

interface NextPanelProps {
  items: WheelItem[]
  onJump: (item: WheelItem) => void
  onReorder: (fromId: string, beforeId: string | null) => void
  hasCustomOrder: boolean
  onResetOrder: () => void
}

/**
 * “What needs doing next” — drag rows to set your own priority order.
 */
export function NextPanel({
  items,
  onJump,
  onReorder,
  hasCustomOrder,
  onResetOrder,
}: NextPanelProps) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  function onDragStart(e: React.DragEvent, id: string) {
    e.dataTransfer.setData('text/plain', id)
    e.dataTransfer.effectAllowed = 'move'
    setDragId(id)
  }

  function onDragEnd() {
    setDragId(null)
    setOverId(null)
  }

  function onDragOverRow(e: React.DragEvent, id: string) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (id !== overId) setOverId(id)
  }

  function onDropRow(e: React.DragEvent, targetId: string) {
    e.preventDefault()
    const fromId = e.dataTransfer.getData('text/plain') || dragId
    if (fromId && fromId !== targetId) {
      onReorder(fromId, targetId)
    }
    setDragId(null)
    setOverId(null)
  }

  return (
    <section className="next-panel" aria-label="What next">
      <div className="next-head">
        <div>
          <h2>What needs doing next</h2>
          <p className="next-hint">Drag the handle to change order</p>
        </div>
        {hasCustomOrder && (
          <button
            type="button"
            className="next-reset"
            onClick={onResetOrder}
            title="Return to automatic ranking"
          >
            Reset order
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="next-empty">Nothing open — or everything is blocked.</p>
      ) : (
        <ol>
          {items.map((item, index) => (
            <li
              key={item.id}
              className={[
                dragId === item.id ? 'is-dragging' : '',
                overId === item.id && dragId !== item.id ? 'is-over' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onDragOver={(e) => onDragOverRow(e, item.id)}
              onDrop={(e) => onDropRow(e, item.id)}
            >
              <span
                className="n-handle"
                draggable
                title="Drag to reorder"
                onDragStart={(e) => onDragStart(e, item.id)}
                onDragEnd={onDragEnd}
                aria-label={`Drag to reorder ${item.title}`}
              >
                ⋮⋮
              </span>
              <span className="n-rank" aria-hidden>
                {index + 1}
              </span>
              <button type="button" className="n-main" onClick={() => onJump(item)}>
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
