import type { ClipboardEntry } from '../lib/clipboard'
import './ClipboardTray.css'

interface ClipboardTrayProps {
  entries: ClipboardEntry[]
  pasteTargetTitle: string
  onPaste: (entryId?: string) => void
  onPasteUnderSelected: (entryId?: string) => void
  canPasteUnderSelected: boolean
  selectedTitle?: string
  onRemove: (entryId: string) => void
  onClear: () => void
  onCut: () => void
  onCopy: () => void
  canCut: boolean
  canCopy: boolean
}

/**
 * Classic TaskWheel clipboard — park circles here, navigate, paste them
 * onto another wheel.
 */
export function ClipboardTray({
  entries,
  pasteTargetTitle,
  onPaste,
  onPasteUnderSelected,
  canPasteUnderSelected,
  selectedTitle,
  onRemove,
  onClear,
  onCut,
  onCopy,
  canCut,
  canCopy,
}: ClipboardTrayProps) {
  return (
    <section className="clip-tray" aria-label="Circle clipboard">
      <div className="clip-head">
        <div>
          <h2>Clipboard</h2>
          <p className="clip-sub">
            Park circles here, move around the map, paste them where they belong.
          </p>
        </div>
        <div className="clip-actions">
          <button
            type="button"
            className="clip-btn"
            onClick={onCut}
            disabled={!canCut}
            title="Cut selected circle onto the clipboard (removes from map)"
          >
            ✂ Cut
          </button>
          <button
            type="button"
            className="clip-btn"
            onClick={onCopy}
            disabled={!canCopy}
            title="Copy selected circle onto the clipboard (keeps original)"
          >
            ▭ Copy
          </button>
          <button
            type="button"
            className="clip-btn clip-primary"
            onClick={() => onPaste()}
            disabled={entries.length === 0}
            title={`Paste onto current wheel: ${pasteTargetTitle}`}
          >
            Paste here
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="clip-empty">
          Empty — select a circle, then <strong>Cut</strong> or <strong>Copy</strong>.
          Navigate with Home / Up, then <strong>Paste here</strong>.
        </p>
      ) : (
        <>
          <ul className="clip-list">
            {entries.map((e, index) => (
              <li key={e.id} className={`clip-card mode-${e.mode}`}>
                <div className="clip-card-main">
                  <span className={`clip-mode ${e.mode}`}>
                    {e.mode === 'cut' ? 'Moving' : 'Copy'}
                  </span>
                  <span className="clip-title">{e.title}</span>
                  <span className="clip-meta">
                    {e.nodes.length === 1
                      ? '1 circle'
                      : `${e.nodes.length} circles (with children)`}
                    {index === 0 ? ' · next paste' : ''}
                  </span>
                </div>
                <div className="clip-card-btns">
                  <button
                    type="button"
                    className="clip-btn sm clip-primary"
                    onClick={() => onPaste(e.id)}
                    title={`Paste under “${pasteTargetTitle}”`}
                  >
                    Paste
                  </button>
                  {canPasteUnderSelected && (
                    <button
                      type="button"
                      className="clip-btn sm"
                      onClick={() => onPasteUnderSelected(e.id)}
                      title={`Paste under selected: ${selectedTitle}`}
                    >
                      Under selected
                    </button>
                  )}
                  <button
                    type="button"
                    className="clip-btn sm ghost"
                    onClick={() => onRemove(e.id)}
                    title={
                      e.mode === 'cut'
                        ? 'Return this cut circle to the top of the map'
                        : 'Remove from clipboard'
                    }
                  >
                    {e.mode === 'cut' ? 'Return' : 'Drop'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="clip-foot">
            <span>
              Paste lands on: <strong>{pasteTargetTitle}</strong>
            </span>
            {entries.length > 1 && (
              <button type="button" className="clip-btn sm ghost" onClick={onClear}>
                Clear tray
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
