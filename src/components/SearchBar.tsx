import { useEffect, useRef, useState } from 'react'
import { pathToItem } from '../lib/tree'
import type { WheelItem } from '../types'
import { STATUS_META } from '../types'
import './SearchBar.css'

interface SearchBarProps {
  onSearch: (q: string) => WheelItem[]
  items: WheelItem[]
  onJump: (item: WheelItem) => void
}

export function SearchBar({ onSearch, items, onJump }: SearchBarProps) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hits, setHits] = useState<WheelItem[]>([])
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!q.trim()) {
      setHits([])
      return
    }
    setHits(onSearch(q).slice(0, 12))
    setOpen(true)
  }, [q, onSearch])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div className="search" ref={wrapRef}>
      <label className="sr-only" htmlFor="tw-search">
        Search wheels, tasks, notes
      </label>
      <input
        id="tw-search"
        type="search"
        placeholder="Search any wheel, project, task, note…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => q.trim() && setOpen(true)}
        autoComplete="off"
      />
      {open && hits.length > 0 && (
        <ul className="search-results" role="listbox">
          {hits.map((h) => {
            const path = pathToItem(items, h.id)
              .map((p) => p.title)
              .join(' → ')
            return (
              <li key={h.id}>
                <button
                  type="button"
                  role="option"
                  onClick={() => {
                    onJump(h)
                    setQ('')
                    setOpen(false)
                  }}
                >
                  <span
                    className="s-dot"
                    style={{ background: STATUS_META[h.status].color }}
                  />
                  <span className="s-body">
                    <span className="s-title">{h.title}</span>
                    <span className="s-path">{path}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {open && q.trim() && hits.length === 0 && (
        <div className="search-empty">No matches for “{q.trim()}”</div>
      )}
    </div>
  )
}
