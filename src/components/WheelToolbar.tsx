import './WheelToolbar.css'

interface WheelToolbarProps {
  canUp: boolean
  canHome: boolean
  canOpenSelected: boolean
  selectedTitle?: string
  focusTitle: string
  clipboardCount: number
  canCut: boolean
  canCopy: boolean
  canPaste: boolean
  canAdvance: boolean
  advanceLabel?: string
  onHome: () => void
  onUp: () => void
  onAddCircle: () => void
  onOpenSelected: () => void
  onCut: () => void
  onCopy: () => void
  onPaste: () => void
  onAdvance: () => void
  onDeleteSelected?: () => void
  canDeleteSelected?: boolean
}

/**
 * Classic TaskWheel-style controls — always next to the diagram,
 * not buried in a top bar. Home / Up / Add / Cut / Copy / Paste / Open.
 */
export function WheelToolbar({
  canUp,
  canHome,
  canOpenSelected,
  selectedTitle,
  focusTitle,
  clipboardCount,
  canCut,
  canCopy,
  canPaste,
  canAdvance,
  advanceLabel,
  onHome,
  onUp,
  onAddCircle,
  onOpenSelected,
  onCut,
  onCopy,
  onPaste,
  onAdvance,
  onDeleteSelected,
  canDeleteSelected,
}: WheelToolbarProps) {
  return (
    <div className="wheel-toolbar" role="toolbar" aria-label="Wheel controls">
      <div className="wheel-toolbar-group">
        <button
          type="button"
          className="wt-btn"
          onClick={onHome}
          disabled={!canHome}
          title="Home — top of the wheel (root subject)"
        >
          <span className="wt-icon" aria-hidden>
            ⌂
          </span>
          <span className="wt-label">Home</span>
        </button>
        <button
          type="button"
          className="wt-btn"
          onClick={onUp}
          disabled={!canUp}
          title="Up one level — parent wheel"
        >
          <span className="wt-icon" aria-hidden>
            ↑
          </span>
          <span className="wt-label">Up</span>
        </button>
      </div>

      <div className="wheel-toolbar-centre" title={focusTitle}>
        <span className="wt-where">You are on</span>
        <span className="wt-focus">{focusTitle}</span>
        {clipboardCount > 0 && (
          <span className="wt-clip-count" title="Circles on the clipboard">
            Clipboard: {clipboardCount}
          </span>
        )}
      </div>

      <div className="wheel-toolbar-group">
        <button
          type="button"
          className="wt-btn wt-primary"
          onClick={onAddCircle}
          title="Add a new circle on this wheel"
        >
          <span className="wt-icon" aria-hidden>
            +
          </span>
          <span className="wt-label">Add</span>
        </button>
        <button
          type="button"
          className="wt-btn"
          onClick={onCut}
          disabled={!canCut}
          title="Cut selected circle to clipboard"
        >
          <span className="wt-icon" aria-hidden>
            ✂
          </span>
          <span className="wt-label">Cut</span>
        </button>
        <button
          type="button"
          className="wt-btn"
          onClick={onCopy}
          disabled={!canCopy}
          title="Copy selected circle to clipboard"
        >
          <span className="wt-icon" aria-hidden>
            ▭
          </span>
          <span className="wt-label">Copy</span>
        </button>
        <button
          type="button"
          className="wt-btn wt-paste"
          onClick={onPaste}
          disabled={!canPaste}
          title="Paste clipboard onto this wheel"
        >
          <span className="wt-icon" aria-hidden>
            ⎘
          </span>
          <span className="wt-label">Paste</span>
        </button>
        <button
          type="button"
          className="wt-btn wt-advance"
          onClick={onAdvance}
          disabled={!canAdvance}
          title={
            advanceLabel
              ? `Advance status → ${advanceLabel}`
              : 'Advance selected circle one step'
          }
        >
          <span className="wt-icon" aria-hidden>
            ▶
          </span>
          <span className="wt-label">Advance</span>
        </button>
        <button
          type="button"
          className={`wt-btn ${canOpenSelected ? 'wt-primary' : ''}`}
          onClick={onOpenSelected}
          disabled={!canOpenSelected}
          title={
            selectedTitle
              ? `Go down into “${selectedTitle}”`
              : 'Click a circle first, then Open to go down a level'
          }
        >
          <span className="wt-icon" aria-hidden>
            ↘
          </span>
          <span className="wt-label">Open</span>
        </button>
        {onDeleteSelected && (
          <button
            type="button"
            className="wt-btn wt-danger"
            onClick={onDeleteSelected}
            disabled={!canDeleteSelected}
            title="Delete the selected circle (and everything under it)"
          >
            <span className="wt-icon" aria-hidden>
              ×
            </span>
            <span className="wt-label">Delete</span>
          </button>
        )}
      </div>
    </div>
  )
}
