import { useMemo, useState } from 'react'
import {
  blockedBy,
  childrenOf,
  countOpenDescendants,
  itemProgress,
  progressArcPath,
} from '../lib/tree'
import type { WheelItem } from '../types'
import { STATUS_META } from '../types'
import './WheelCanvas.css'

interface WheelCanvasProps {
  focus: WheelItem
  ringItems: WheelItem[]
  allItems: WheelItem[]
  selectedId: string
  onSelect: (id: string) => void
  onEnter: (id: string) => void
  onMove: (id: string, newParentId: string | null, beforeId?: string | null) => void
  /** Add a new circle on this wheel (classic TaskWheel “new step”) */
  onAddCircle: () => void
  /** Double-click centre goes up if possible */
  onUp?: () => void
  canUp?: boolean
}

const SIZE = 540
const CX = SIZE / 2
const CY = SIZE / 2
const CHILD_R = 175
const NODE_R = 46
const CENTRE_R = 72
const ADD_R = 34

function polar(angleDeg: number, r: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) }
}

function wrapTitle(title: string, max = 14): string[] {
  if (title.length <= max) return [title]
  const words = title.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length > max && line) {
      lines.push(line)
      line = w
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

export function WheelCanvas({
  focus,
  ringItems,
  allItems,
  selectedId,
  onSelect,
  onEnter,
  onMove,
  onAddCircle,
  onUp,
  canUp,
}: WheelCanvasProps) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  // Reserve one slot on the ring for the “+” add circle
  const layout = useMemo(() => {
    const totalSlots = ringItems.length + 1
    const n = Math.max(totalSlots, 1)
    return ringItems.map((child, i) => {
      const angle = (360 / n) * i
      const pos = polar(angle, CHILD_R)
      return { child, ...pos, angle }
    })
  }, [ringItems])

  const addSlot = useMemo(() => {
    const totalSlots = ringItems.length + 1
    const n = Math.max(totalSlots, 1)
    const angle = (360 / n) * ringItems.length
    return polar(angle, CHILD_R)
  }, [ringItems.length])

  function clearDrag() {
    setDragId(null)
    setDropTarget(null)
  }

  function startDrag(e: React.DragEvent, id: string) {
    e.dataTransfer.setData('text/plain', id)
    e.dataTransfer.effectAllowed = 'move'
    setDragId(id)
  }

  function dropOn(targetId: string, movingId?: string | null) {
    const id = movingId || dragId
    if (!id || id === targetId) {
      clearDrag()
      return
    }
    onMove(id, targetId)
    clearDrag()
  }

  const focusBlocked = blockedBy(allItems, focus)
  const focusOpenKids = countOpenDescendants(allItems, focus.id)
  const focusProgress = itemProgress(allItems, focus.id)
  const centreArc = progressArcPath(0, 0, CENTRE_R + 14, focusProgress.percent)

  return (
    <div className="canvas-shell">
      <svg
        className="wheel-canvas"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Wheel for ${focus.title}`}
      >
        <circle cx={CX} cy={CY} r={CHILD_R} className="guide-ring" fill="none" />

        {layout.map(({ child, x, y }) => (
          <line
            key={`spoke-${child.id}`}
            x1={CX}
            y1={CY}
            x2={x}
            y2={y}
            className={`spoke ${selectedId === child.id ? 'is-hot' : ''}`}
          />
        ))}

        {/* Spoke to add slot */}
        <line
          x1={CX}
          y1={CY}
          x2={addSlot.x}
          y2={addSlot.y}
          className="spoke spoke-add"
        />

        {layout.map(({ child, x, y }) => {
          const meta = STATUS_META[child.status]
          const selected = selectedId === child.id
          const blocked = blockedBy(allItems, child).length > 0
          const kidCount = childrenOf(allItems, child.id).length
          const asanaCount = (child.asanaLinks ?? []).length
          const progress = itemProgress(allItems, child.id)
          const lines = wrapTitle(child.title)
          const isDrop = dropTarget === child.id
          const ringR = NODE_R + 7
          const arc = progressArcPath(0, 0, ringR, progress.percent)

          return (
            <g
              key={child.id}
              className={`node child-node ${selected ? 'is-selected' : ''} ${
                dragId === child.id ? 'is-dragging' : ''
              } ${isDrop ? 'is-drop' : ''} ${
                child.status === 'complete' ? 'is-complete' : ''
              }`}
              transform={`translate(${x}, ${y})`}
            >
              {/* Progress track + arc */}
              <circle
                r={ringR}
                className="progress-track"
                fill="none"
                pointerEvents="none"
              />
              {arc && (
                <path
                  d={arc}
                  className="progress-arc"
                  fill="none"
                  stroke={
                    progress.percent >= 100 ? '#1F7D2A' : '#84C030'
                  }
                  strokeWidth={4}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              )}
              <circle
                r={NODE_R}
                className="node-body"
                fill={meta.color}
                stroke={selected ? '#001848' : '#fff'}
                strokeWidth={selected ? 3.5 : 2}
              />
              {blocked && (
                <circle
                  r={NODE_R}
                  className="node-blocked"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  strokeDasharray="4 3"
                  pointerEvents="none"
                />
              )}
              <text className="node-text" textAnchor="middle" pointerEvents="none">
                {lines.map((ln, i) => (
                  <tspan key={i} x={0} y={(i - (lines.length - 1) / 2) * 12}>
                    {ln}
                  </tspan>
                ))}
              </text>
              {progress.percent > 0 && progress.percent < 100 && (
                <text
                  className="progress-pct"
                  textAnchor="middle"
                  y={NODE_R - 6}
                  pointerEvents="none"
                >
                  {progress.percent}%
                </text>
              )}
              {kidCount > 0 && (
                <g
                  transform={`translate(${NODE_R - 10}, ${-NODE_R + 10})`}
                  pointerEvents="none"
                >
                  <circle r={11} className="badge-bg" />
                  <text className="badge-text" textAnchor="middle" dy="0.35em">
                    {kidCount}
                  </text>
                </g>
              )}
              {asanaCount > 0 && (
                <g
                  transform={`translate(${-NODE_R + 10}, ${-NODE_R + 10})`}
                  pointerEvents="none"
                >
                  <circle r={11} className="asana-badge-bg" />
                  <text
                    className="asana-badge-text"
                    textAnchor="middle"
                    dy="0.35em"
                  >
                    A
                  </text>
                </g>
              )}
              <foreignObject
                x={-NODE_R}
                y={-NODE_R}
                width={NODE_R * 2}
                height={NODE_R * 2}
                className="node-fo"
              >
                <div
                  className="node-hit"
                  draggable
                  title={`${child.title}\n${meta.label} · ${progress.percent}% done${
                    progress.hasChildren
                      ? ` (${progress.leavesDone}/${progress.leaves} leaves)`
                      : ''
                  }${blocked ? ' · blocked' : ''}${
                    kidCount ? ` · ${kidCount} inside` : ''
                  }${asanaCount ? ` · ${asanaCount} Asana process` : ''}\nClick select · Double-click open · Drag to nest`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect(child.id)
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    onEnter(child.id)
                  }}
                  onDragStart={(e) => startDrag(e, child.id)}
                  onDragEnd={clearDrag}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDropTarget(child.id)
                  }}
                  onDragLeave={() => {
                    if (dropTarget === child.id) setDropTarget(null)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    const id = e.dataTransfer.getData('text/plain') || dragId
                    dropOn(child.id, id)
                  }}
                />
              </foreignObject>
            </g>
          )
        })}

        {/* Ghost “+” circle — always available on the ring */}
        <g
          className="node add-node"
          transform={`translate(${addSlot.x}, ${addSlot.y})`}
        >
          <circle r={ADD_R} className="add-body" />
          <text className="add-plus" textAnchor="middle" dy="0.35em">
            +
          </text>
          <text className="add-caption" textAnchor="middle" y={ADD_R + 16}>
            Add
          </text>
          <foreignObject
            x={-ADD_R}
            y={-ADD_R}
            width={ADD_R * 2}
            height={ADD_R * 2}
            className="node-fo"
          >
            <div
              className="node-hit add-hit"
              title="Add a new circle on this wheel"
              onClick={(e) => {
                e.stopPropagation()
                onAddCircle()
              }}
            />
          </foreignObject>
        </g>

        {/* Centre focus */}
        <g
          className={`node centre-node ${
            selectedId === focus.id ? 'is-selected' : ''
          } ${dropTarget === focus.id ? 'is-drop' : ''}`}
          transform={`translate(${CX}, ${CY})`}
        >
          <circle r={CENTRE_R + 14} className="progress-track centre-track" fill="none" pointerEvents="none" />
          {centreArc && (
            <path
              d={centreArc}
              className="progress-arc centre-arc"
              fill="none"
              stroke={
                focusProgress.percent >= 100 ? '#1F7D2A' : '#84C030'
              }
              strokeWidth={5}
              strokeLinecap="round"
              pointerEvents="none"
            />
          )}
          <circle r={CENTRE_R + 8} className="centre-ring" pointerEvents="none" />
          <circle
            r={CENTRE_R}
            className="centre-body"
            fill="#001848"
            stroke={STATUS_META[focus.status].color}
            strokeWidth={5}
          />
          <text className="centre-text" textAnchor="middle" pointerEvents="none">
            {wrapTitle(focus.title, 16).map((ln, i, arr) => (
              <tspan key={i} x={0} y={(i - (arr.length - 1) / 2) * 14 - 8}>
                {ln}
              </tspan>
            ))}
          </text>
          <text className="centre-meta" textAnchor="middle" y={28} pointerEvents="none">
            {focusProgress.percent}% done
          </text>
          <text className="centre-meta" textAnchor="middle" y={42} pointerEvents="none">
            {focusOpenKids > 0
              ? `${focusOpenKids} open below`
              : STATUS_META[focus.status].short}
          </text>
          {focusBlocked.length > 0 && (
            <text
              className="centre-blocked"
              textAnchor="middle"
              y={50}
              pointerEvents="none"
            >
              blocked
            </text>
          )}
          <foreignObject
            x={-CENTRE_R}
            y={-CENTRE_R}
            width={CENTRE_R * 2}
            height={CENTRE_R * 2}
            className="node-fo"
          >
            <div
              className="node-hit centre-hit"
              title={
                canUp
                  ? `${focus.title} — click to select · double-click to go Up`
                  : `${focus.title} — centre of this wheel. Drop items here to nest under it.`
              }
              onClick={() => onSelect(focus.id)}
              onDoubleClick={() => {
                if (canUp && onUp) onUp()
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDropTarget(focus.id)
              }}
              onDragLeave={() => {
                if (dropTarget === focus.id) setDropTarget(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                const id = e.dataTransfer.getData('text/plain') || dragId
                dropOn(focus.id, id)
              }}
            />
          </foreignObject>
        </g>
      </svg>

      {ringItems.length === 0 && (
        <p className="empty-wheel">
          Empty wheel — click the green <strong>+</strong> circle to add your
          first piece.
        </p>
      )}

      <p className="canvas-hint">
        <strong>+</strong> adds a circle · <strong>Home</strong> = top ·{' '}
        <strong>Up</strong> = parent · Double-click a circle to open it · Drag to
        nest
      </p>
    </div>
  )
}
