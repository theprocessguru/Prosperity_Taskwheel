import type { WheelItem } from '../types'
import './Breadcrumb.css'

interface BreadcrumbProps {
  path: WheelItem[]
  onNavigate: (id: string) => void
  onUp: () => void
  canUp: boolean
}

export function Breadcrumb({ path, onNavigate, onUp, canUp }: BreadcrumbProps) {
  const root = path[0]
  return (
    <nav className="crumb" aria-label="Wheel path">
      <button
        type="button"
        className="crumb-up"
        onClick={onUp}
        disabled={!canUp}
        title="Up one level — parent wheel"
      >
        ↑ Up
      </button>
      {root && path.length > 1 && (
        <button
          type="button"
          className="crumb-root"
          onClick={() => onNavigate(root.id)}
          title="Jump to top of this wheel"
        >
          ⌂ {root.title}
        </button>
      )}
      <ol>
        {path.map((p, i) => {
          const last = i === path.length - 1
          return (
            <li key={p.id}>
              {i > 0 && <span className="sep">/</span>}
              {last ? (
                <span className="current" aria-current="page">
                  {p.title}
                </span>
              ) : (
                <button type="button" onClick={() => onNavigate(p.id)}>
                  {p.title}
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
