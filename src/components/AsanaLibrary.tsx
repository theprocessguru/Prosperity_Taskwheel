import { asanaKindLabel } from '../lib/asana'
import { allAsanaLinks } from '../lib/tree'
import type { WheelItem } from '../types'
import './AsanaLibrary.css'

interface AsanaLibraryProps {
  items: WheelItem[]
  onJump: (item: WheelItem) => void
}

/**
 * Index of every Asana process/procedure linked from the map —
 * so Steve can jump from documentation back to the picture.
 */
export function AsanaLibrary({ items, onJump }: AsanaLibraryProps) {
  const rows = allAsanaLinks(items)

  return (
    <section className="asana-lib" aria-label="Asana processes on this map">
      <div className="asana-lib-head">
        <h2>Asana processes on this map</h2>
        <span className="asana-lib-count">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="asana-lib-empty">
          Nothing linked yet. Select a wheel item → paste its Asana process or
          procedure URL in the panel.
        </p>
      ) : (
        <ul>
          {rows.map(({ item, link }) => (
            <li key={link.id}>
              <a
                className="asana-lib-open"
                href={link.url}
                target="_blank"
                rel="noreferrer"
                title="Open in Asana"
              >
                Open
              </a>
              <button
                type="button"
                className="asana-lib-item"
                onClick={() => onJump(item)}
              >
                <span className="asana-lib-kind">
                  {asanaKindLabel(link.kind)}
                </span>
                <span className="asana-lib-titles">
                  <span className="asana-lib-process">{link.title}</span>
                  <span className="asana-lib-wheel">on {item.title}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
