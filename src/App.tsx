import { useEffect } from 'react'
import { AsanaLibrary } from './components/AsanaLibrary'
import { Breadcrumb } from './components/Breadcrumb'
import { ClipboardTray } from './components/ClipboardTray'
import { HyperfocusPanel } from './components/HyperfocusPanel'
import { LightningPanel } from './components/LightningPanel'
import { NextPanel } from './components/NextPanel'
import { NodeDetail } from './components/NodeDetail'
import { SearchBar } from './components/SearchBar'
import { WheelCanvas } from './components/WheelCanvas'
import { WheelToolbar } from './components/WheelToolbar'
import { useWheelStore } from './hooks/useWheelStore'
import type { ItemStatus, WheelItem } from './types'
import { STATUS_ADVANCE, STATUS_META } from './types'
import './App.css'

interface AppProps {
  userName?: string
  onLock?: () => void
}

function App({ userName, onLock }: AppProps) {
  const store = useWheelStore()
  const {
    items,
    clipboard,
    hyperfocusIds,
    nextItems,
    hasCustomNextOrder,
    reorderNextItem,
    resetNextOrder,
    focus,
    focusId,
    children,
    breadcrumb,
    selectedId,
    selected,
    enter,
    goUp,
    goToRoot,
    select,
    addChild,
    addChildrenFromList,
    addRoot,
    reorderSiblings,
    removeItem,
    cutToClipboard,
    copyToClipboard,
    pasteFromClipboard,
    removeFromClipboard,
    clearClipboard,
    advanceStatus,
    toggleHyperfocus,
    clearHyperfocus,
    fillHyperfocus,
    resetSeed,
    find,
  } = store

  function jumpTo(item: WheelItem) {
    if (item.parentId) {
      store.setFocusId(item.parentId)
    } else {
      store.setFocusId(item.id)
    }
    select(item.id)
  }

  function addCircle() {
    const id = addChild(focusId, 'New circle', 'idea')
    select(id)
  }

  function openSelected() {
    if (!selected) return
    if (selected.id !== focusId) {
      enter(selected.id)
    }
  }

  function deleteSelected() {
    if (!selected) return
    if (selected.parentId === null) {
      const roots = items.filter((i) => i.parentId === null)
      if (roots.length <= 1) {
        alert('You need at least one top-level subject. Create another first.')
        return
      }
    }
    if (
      !confirm(
        `Delete “${selected.title}” and everything under it? This cannot be undone.`,
      )
    ) {
      return
    }
    removeItem(selected.id)
  }

  function doCut() {
    if (!selected) return
    if (selected.parentId === null) {
      const roots = items.filter((i) => i.parentId === null)
      if (roots.length <= 1) {
        alert('Cannot cut the only top-level subject. Create another first.')
        return
      }
    }
    const ok = cutToClipboard(selected.id)
    if (!ok) alert('Could not cut that circle.')
  }

  function doCopy() {
    if (!selected) return
    const ok = copyToClipboard(selected.id)
    if (!ok) alert('Could not copy that circle.')
  }

  function doPaste(entryId?: string) {
    const id = pasteFromClipboard(focusId, entryId)
    if (!id) {
      if (clipboard.length === 0) alert('Clipboard is empty.')
      return
    }
    select(id)
  }

  function doPasteUnderSelected(entryId?: string) {
    if (!selected) return
    const id = pasteFromClipboard(selected.id, entryId)
    if (id) select(id)
  }

  function doAdvance() {
    if (!selected) return
    advanceStatus(selected.id)
  }

  const canCutCopy = !!selected
  const canCut =
    canCutCopy &&
    !(
      selected?.parentId === null &&
      items.filter((i) => i.parentId === null).length <= 1
    )
  const canPaste = clipboard.length > 0
  const canPasteUnderSelected =
    canPaste && !!selected && selected.id !== focusId
  const canAdvance =
    !!selected && STATUS_ADVANCE[selected.status] !== selected.status
  const advanceLabel = selected
    ? STATUS_META[STATUS_ADVANCE[selected.status]].label
    : undefined

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.target as HTMLElement)?.isContentEditable) return

      const mod = e.metaKey || e.ctrlKey

      if (mod && e.key.toLowerCase() === 'x') {
        e.preventDefault()
        doCut()
        return
      }
      if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        doCopy()
        return
      }
      if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault()
        doPaste()
        return
      }
      if (mod && e.key.toLowerCase() === 'enter') {
        e.preventDefault()
        doAdvance()
        return
      }
      if (e.key === ']' && !mod) {
        e.preventDefault()
        doAdvance()
        return
      }
      if (e.key === 'f' && !mod && selected) {
        e.preventDefault()
        toggleHyperfocus(selected.id)
        return
      }

      if (e.key === 'Home' || (e.key === 'h' && !mod)) {
        e.preventDefault()
        goToRoot()
      } else if (e.key === 'Backspace' && !mod) {
        e.preventDefault()
        goUp()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        goUp()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        addCircle()
      } else if (e.key === 'Enter' && selected && selected.id !== focusId) {
        e.preventDefault()
        enter(selected.id)
      } else if (
        (e.key === 'Delete' || (e.key === 'Backspace' && mod)) &&
        selected
      ) {
        e.preventDefault()
        deleteSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, selected, selectedId, items, clipboard, hyperfocusIds])

  if (!focus) {
    return (
      <div className="app boot">
        <p>No central subject yet.</p>
        <button type="button" className="btn-primary" onClick={() => addRoot()}>
          Create central wheel
        </button>
      </div>
    )
  }

  const canUp = !!focus.parentId
  const canHome = true
  const canOpenSelected = !!selected && selected.id !== focusId
  const canDeleteSelected =
    !!selected &&
    !(
      selected.parentId === null &&
      items.filter((i) => i.parentId === null).length <= 1
    )

  return (
    <div className="app">
      <header className="top">
        <div className="brand-block">
          <span className="logo" aria-hidden />
          <div>
            <p className="kicker">Personal visual planning</p>
            <h1>Prosperity TaskWheel</h1>
          </div>
        </div>

        <SearchBar onSearch={find} items={items} onJump={jumpTo} />

        <div className="top-actions">
          {userName && (
            <span className="user-chip" title="Signed in">
              {userName}
            </span>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => addRoot('New central subject')}
            title="Start a separate top-level subject"
          >
            + New top wheel
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              if (
                confirm(
                  'Reset to the sample Prosperity Partnership map? Your current map will be replaced.',
                )
              ) {
                resetSeed()
              }
            }}
          >
            Reset sample
          </button>
          {onLock && (
            <button
              type="button"
              className="btn-ghost"
              onClick={onLock}
              title="Lock the app — requires passcode again"
            >
              Lock
            </button>
          )}
        </div>
      </header>

      <div className="nav-row">
        <Breadcrumb
          path={breadcrumb}
          onNavigate={enter}
          onUp={goUp}
          canUp={canUp}
        />
        <button
          type="button"
          className="btn-home-nav"
          onClick={goToRoot}
          title="Jump to the top of the wheel"
        >
          ⌂ Home
        </button>
      </div>

      <p className="product-test">
        What are we doing · Where does it belong · What next · How far along
      </p>

      <main className="main">
        <div className="left-col">
          <div className="wheel-stage">
            <WheelToolbar
              canUp={canUp}
              canHome={canHome}
              canOpenSelected={canOpenSelected}
              selectedTitle={selected?.title}
              focusTitle={focus.title}
              clipboardCount={clipboard.length}
              canCut={canCut}
              canCopy={canCutCopy}
              canPaste={canPaste}
              canAdvance={canAdvance}
              advanceLabel={advanceLabel}
              onHome={goToRoot}
              onUp={goUp}
              onAddCircle={addCircle}
              onOpenSelected={openSelected}
              onCut={doCut}
              onCopy={doCopy}
              onPaste={() => doPaste()}
              onAdvance={doAdvance}
              onDeleteSelected={deleteSelected}
              canDeleteSelected={canDeleteSelected}
            />
            <WheelCanvas
              focus={focus}
              ringItems={children}
              allItems={items}
              selectedId={selectedId}
              onSelect={select}
              onEnter={enter}
              onReorder={reorderSiblings}
              onUp={goUp}
              canUp={canUp}
            />
            <ClipboardTray
              entries={clipboard}
              pasteTargetTitle={focus.title}
              onPaste={doPaste}
              onPasteUnderSelected={doPasteUnderSelected}
              canPasteUnderSelected={canPasteUnderSelected}
              selectedTitle={selected?.title}
              onRemove={removeFromClipboard}
              onClear={clearClipboard}
              onCut={doCut}
              onCopy={doCopy}
              canCut={canCut}
              canCopy={canCutCopy}
            />
            <LightningPanel
              focusTitle={focus.title}
              selectedTitle={selected?.title}
              canTargetSelected={!!selected && selected.id !== focusId}
              onCreate={(titles, target, status: ItemStatus) => {
                const parentId =
                  target === 'selected' && selected ? selected.id : focusId
                const ids = addChildrenFromList(parentId, titles, status)
                if (ids[0]) select(ids[0])
                // If we nested under selected, open that wheel so new circles appear
                if (target === 'selected' && selected) {
                  enter(selected.id)
                }
              }}
            />
          </div>

          <HyperfocusPanel
            items={items}
            pinnedIds={hyperfocusIds}
            onJump={jumpTo}
            onTogglePin={toggleHyperfocus}
            onAdvance={advanceStatus}
            onClear={clearHyperfocus}
            onAutoFill={fillHyperfocus}
          />

          <AsanaLibrary items={items} onJump={jumpTo} />
        </div>
        <div className="right-col">
          <NodeDetail store={store} />
          <NextPanel
            items={nextItems}
            onJump={jumpTo}
            onReorder={reorderNextItem}
            hasCustomOrder={hasCustomNextOrder}
            onResetOrder={resetNextOrder}
          />
        </div>
      </main>

      <footer className="foot">
        <p>
          Progress rings · Advance · Hyperfocus top 3 · clipboard · Asana
          processes.
        </p>
        <p className="keys">
          <kbd>]</kbd> or <kbd>⌘↵</kbd> advance · <kbd>F</kbd> hyperfocus pin ·{' '}
          <kbd>⌘X</kbd>/<kbd>⌘C</kbd>/<kbd>⌘V</kbd> clipboard · <kbd>H</kbd>{' '}
          home
        </p>
      </footer>
    </div>
  )
}

export default App
