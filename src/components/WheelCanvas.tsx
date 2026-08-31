import { useMemo, useRef, useState } from 'react'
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
  /** Drag onto another circle (or its clock number) to change order (1 = 12 o’clock) */
  onReorder: (movingId: string, targetId: string) => void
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

function polar(angleDeg: number, r: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) }
}

function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number) {
  const pt = svg.createSVGPoint()
  pt.x = clientX
  pt.y = clientY
  const ctm = svg.getScreenCTM()
  if (!ctm) return { x: 0, y: 0 }
  const p = pt.matrixTransform(ctm.inverse())
  return { x: p.x, y: p.y }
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
  onReorder,
  onUp,
  canUp,
}: WheelCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const skipClick = useRef(false)
  const lastTap = useRef<{ id: string; time: number } | null>(null)
  const onSelectRef = useRef(onSelect)
  const onEnterRef = useRef(onEnter)
  onSelectRef.current = onSelect
  onEnterRef.current = onEnter
  const [drag, setDrag] = useState<{
    id: string
    x: number
    y: number
    active: boolean
  } | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  const layout = useMemo(() => {
    const n = Math.max(ringItems.length, 1)
    return ringItems.map((child, i) => {
      const angle = (360 / n) * i
      const pos = polar(angle, CHILD_R)
      const num = polar(angle, CHILD_R * 0.52)
      return { child, ...pos, nx: num.x, ny: num.y, angle, position: i + 1 }
    })
  }, [ringItems])

  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const onReorderRef = useRef(onReorder)
  onReorderRef.current = onReorder

  function hitNodeAt(x: number, y: number): string | null {
    let best: { id: string; d: number } | null = null
    for (const item of layoutRef.current) {
      const d = Math.hypot(x - item.x, y - item.y)
      if (d <= NODE_R + 10 && (!best || d < best.d)) {
        best = { id: item.child.id, d }
      }
    }
    return best?.id ?? null
  }

  function hitDropAt(x: number, y: number, ignoreId: string): string | null {
    let best: { id: string; d: number } | null = null
    for (const item of layoutRef.current) {
      if (item.child.id === ignoreId) continue
      const dNode = Math.hypot(x - item.x, y - item.y)
      if (dNode <= NODE_R + 18 && (!best || dNode < best.d)) {
        best = { id: item.child.id, d: dNode }
      }
      const dNum = Math.hypot(x - item.nx, y - item.ny)
      if (dNum <= 24 && (!best || dNum < best.d)) {
        best = { id: item.child.id, d: dNum }
      }
    }
    return best?.id ?? null
  }

  function beginDrag(
    clientX: number,
    clientY: number,
    id: string,
    pointerId?: number,
  ) {
    const svg = svgRef.current
    if (!svg) return
    const start = clientToSvg(svg, clientX, clientY)
    const startClient = { x: clientX, y: clientY }
    let active = false
    let target: string | null = null
    setDrag({ id, x: start.x, y: start.y, active: false })
    setDropTarget(null)

    if (pointerId !== undefined) {
      try {
        svg.setPointerCapture(pointerId)
      } catch {
        /* Comet / some Chromium builds reject capture on <svg> */
      }
    }

    const onMove = (ev: Event) => {
      if (!('clientX' in ev)) return
      const { clientX: mx, clientY: my } = ev as PointerEvent | MouseEvent
      const p = clientToSvg(svg, mx, my)
      if (
        !active &&
        Math.hypot(mx - startClient.x, my - startClient.y) > 16
      ) {
        active = true
        skipClick.current = true
      }
      if (!active) return
      ev.preventDefault()
      target = hitDropAt(p.x, p.y, id)
      setDropTarget(target)
      setDrag({ id, x: p.x, y: p.y, active: true })
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      if (pointerId !== undefined) {
        try {
          svg.releasePointerCapture(pointerId)
        } catch {
          /* ignore */
        }
      }
      if (active && target) {
        onReorderRef.current(id, target)
      } else if (!active) {
        const now = Date.now()
        const prev = lastTap.current
        if (prev && prev.id === id && now - prev.time < 700) {
          lastTap.current = null
          onEnterRef.current(id)
        } else {
          lastTap.current = { id, time: now }
          onSelectRef.current(id)
        }
      }
      setDrag(null)
      setDropTarget(null)
    }

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function onSvgPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return
    const svg = svgRef.current
    if (!svg) return
    const p = clientToSvg(svg, e.clientX, e.clientY)
    const id = hitNodeAt(p.x, p.y)
    if (!id) return
    beginDrag(e.clientX, e.clientY, id, e.pointerId)
  }

  function handleNodeClick(id: string) {
    if (skipClick.current) {
      skipClick.current = false
      return
    }
    onSelect(id)
  }

  const focusBlocked = blockedBy(allItems, focus)
  const focusOpenKids = countOpenDescendants(allItems, focus.id)
  const focusProgress = itemProgress(allItems, focus.id)
  const centreArc = progressArcPath(0, 0, CENTRE_R + 14, focusProgress.percent)

  return (
    <div className="canvas-shell">
      <svg
        ref={svgRef}
        className={`wheel-canvas ${drag?.active ? 'is-dragging' : ''}`}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="group"
        aria-label={`Wheel for ${focus.title}`}
        onPointerDown={onSvgPointerDown}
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

        {layout.map(({ child, nx, ny, position }) => (
          <g
            key={`num-${child.id}`}
            className={`spoke-num ${
              dropTarget === child.id ? 'is-drop' : ''
            }`}
            transform={`translate(${nx}, ${ny})`}
          >
            <circle r={12} className="spoke-num-bg" />
            <text
              className="spoke-num-text"
              textAnchor="middle"
              dy="0.38em"
              pointerEvents="none"
            >
              {position}
            </text>
          </g>
        ))}

        {layout.map(({ child, x, y, position }) => {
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
                drag?.id === child.id ? 'is-dragging' : ''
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
              <circle
                r={NODE_R + 8}
                fill="#fff"
                fillOpacity={0}
                pointerEvents="all"
                className="node-hit-svg"
                style={{ cursor: drag?.active ? 'grabbing' : 'grab' }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleNodeClick(child.id)
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  lastTap.current = null
                  onEnter(child.id)
                }}
              >
                <title>{`${child.title}
Position ${position}${position === 1 ? ' (12 o’clock)' : ''}
${meta.label} · ${progress.percent}% done${
                  progress.hasChildren
                    ? ` (${progress.leavesDone}/${progress.leaves} tasks)`
                    : ''
                }${blocked ? ' · blocked' : ''}${
                  kidCount ? ` · ${kidCount} inside` : ''
                }${asanaCount ? ` · ${asanaCount} Asana process` : ''}
Press and slide onto another circle to change order · Double-click to open`}</title>
              </circle>
            </g>
          )
        })}

        {/* Centre focus */}
        <g
          className={`node centre-node ${
            selectedId === focus.id ? 'is-selected' : ''
          }`}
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
            {focusProgress.hasChildren || focus.status === 'complete'
              ? `${focusProgress.percent}% done`
              : STATUS_META[focus.status].short}
          </text>
          <text className="centre-meta" textAnchor="middle" y={42} pointerEvents="none">
            {focusProgress.hasChildren
              ? `${focusProgress.leavesDone} of ${focusProgress.leaves} tasks`
              : focusOpenKids > 0
                ? `${focusOpenKids} open below`
                : 'no tasks below'}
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
          <circle
            r={CENTRE_R}
            fill="transparent"
            className="node-hit-svg"
            style={{ cursor: 'pointer' }}
            onClick={() => onSelect(focus.id)}
            onDoubleClick={() => {
              if (canUp && onUp) onUp()
            }}
          >
            <title>
              {canUp
                ? `${focus.title} — click to select · double-click to go Up`
                : `${focus.title} — centre of this wheel`}
            </title>
          </circle>
        </g>

        {drag?.active && (
          <g
            className="ghost-node"
            transform={`translate(${drag.x}, ${drag.y})`}
            pointerEvents="none"
          >
            <circle r={NODE_R} className="ghost-body" />
          </g>
        )}
      </svg>

      {ringItems.length === 0 && (
        <p className="empty-wheel">
          Empty wheel — use the <strong>Add</strong> button to put your first
          piece on it.
        </p>
      )}

      <p className="canvas-hint">
        Click a circle to select it · Click again (or use <strong>Open</strong>)
        to go down · Slide onto another circle to change order
      </p>
    </div>
  )
}
