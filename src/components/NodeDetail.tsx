import { useState } from 'react'
import { ASANA_KIND_OPTIONS, asanaKindLabel, isAsanaUrl } from '../lib/asana'
import {
  blockedBy,
  childrenOf,
  getItem,
  itemProgress,
  pathToItem,
} from '../lib/tree'
import type { WheelStore } from '../hooks/useWheelStore'
import {
  PRIORITY_OPTIONS,
  STATUS_ADVANCE,
  STATUS_META,
  STATUS_OPTIONS,
  STATUS_RETREAT,
  type AsanaKind,
  type Priority,
  type ItemStatus,
} from '../types'
import './NodeDetail.css'

interface NodeDetailProps {
  store: WheelStore
}

export function NodeDetail({ store }: NodeDetailProps) {
  const {
    items,
    selected,
    focusId,
    enter,
    goUp,
    updateItem,
    addChild,
    removeItem,
    setStatus,
    advanceStatus,
    retreatStatus,
    setPriority,
    hyperfocusIds,
    toggleHyperfocus,
    toggleDependency,
    toggleRelated,
    addLink,
    removeLink,
    addAttachment,
    removeAttachment,
    addAsanaLink,
    removeAsanaLink,
    moveItem,
  } = store

  const [linkLabel, setLinkLabel] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [attName, setAttName] = useState('')
  const [attRef, setAttRef] = useState('')
  const [depPick, setDepPick] = useState('')
  const [relPick, setRelPick] = useState('')
  const [parentPick, setParentPick] = useState('')
  const [asanaUrl, setAsanaUrl] = useState('')
  const [asanaTitle, setAsanaTitle] = useState('')
  const [asanaKind, setAsanaKind] = useState<AsanaKind>('process')
  const [asanaNote, setAsanaNote] = useState('')
  const [asanaError, setAsanaError] = useState('')

  if (!selected) {
    return (
      <aside className="detail empty">
        <p>Select an item on the wheel.</p>
      </aside>
    )
  }

  const kids = childrenOf(items, selected.id)
  const blockers = blockedBy(items, selected)
  const parent = selected.parentId
    ? getItem(items, selected.parentId)
    : undefined
  const path = pathToItem(items, selected.id)
  const progress = itemProgress(items, selected.id)
  const nextStatus = STATUS_ADVANCE[selected.status]
  const prevStatus = STATUS_RETREAT[selected.status]
  const canAdvance = nextStatus !== selected.status
  const canRetreat = prevStatus !== selected.status
  const isPinned = hyperfocusIds.includes(selected.id)

  const otherItems = items.filter((i) => i.id !== selected.id)

  function onAddChild() {
    const id = addChild(selected!.id, 'New item', 'idea')
    enter(selected!.id)
    store.select(id)
  }

  function onDelete() {
    if (
      !confirm(
        `Remove “${selected!.title}” and everything under it? This cannot be undone.`,
      )
    ) {
      return
    }
    removeItem(selected!.id)
  }

  return (
    <aside className="detail" aria-label="Item details">
      <header className="detail-head">
        <div
          className="status-chip"
          style={{ background: STATUS_META[selected.status].color }}
        >
          {STATUS_META[selected.status].label}
        </div>
        {blockers.length > 0 && (
          <div className="blocked-chip">Blocked by {blockers.length}</div>
        )}
        <div className="detail-actions-top">
          {selected.id !== focusId && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => enter(selected.id)}
            >
              Open as wheel
            </button>
          )}
          {selected.parentId && selected.id === focusId && (
            <button type="button" className="btn-secondary" onClick={goUp}>
              Up one level
            </button>
          )}
        </div>
      </header>

      <label className="field">
        <span>Title</span>
        <input
          value={selected.title}
          onChange={(e) => updateItem(selected.id, { title: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          rows={3}
          value={selected.description}
          onChange={(e) =>
            updateItem(selected.id, { description: e.target.value })
          }
          placeholder="What is this? Where does it belong in the bigger picture?"
        />
      </label>

      <label className="field">
        <span>Notes</span>
        <textarea
          rows={3}
          value={selected.notes}
          onChange={(e) => updateItem(selected.id, { notes: e.target.value })}
          placeholder="Spoken thinking, decisions, open questions…"
        />
      </label>

      <section className="block progress-block">
        <h3>Progress</h3>
        <div className="progress-bar-wrap">
          <div
            className="progress-bar-fill"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="muted">
          <strong>{progress.percent}%</strong>
          {progress.hasChildren
            ? ` · ${progress.leavesDone} of ${progress.leaves} tasks complete`
            : progress.percent === 100
              ? ' · this task is complete'
              : ' · 0% until this task is marked Complete'}
        </p>
        <div className="progress-step-btns">
          <button
            type="button"
            className="btn-secondary"
            disabled={!canRetreat}
            onClick={() => retreatStatus(selected.id)}
            title={
              canRetreat
                ? `Back to ${STATUS_META[prevStatus].label}`
                : 'Already at start'
            }
          >
            ← Back
          </button>
          <button
            type="button"
            className="btn-primary sm"
            disabled={!canAdvance}
            onClick={() => advanceStatus(selected.id)}
            title={
              canAdvance
                ? `Advance to ${STATUS_META[nextStatus].label}`
                : 'Already complete'
            }
          >
            Advance → {canAdvance ? STATUS_META[nextStatus].label : 'Done'}
          </button>
          <button
            type="button"
            className={`btn-secondary ${isPinned ? 'is-pinned' : ''}`}
            onClick={() => toggleHyperfocus(selected.id)}
            title={
              isPinned
                ? 'Remove from Hyperfocus top 3'
                : 'Pin as one of today’s top 3'
            }
          >
            {isPinned ? '★ Hyperfocus' : '☆ Hyperfocus'}
          </button>
        </div>
      </section>

      <div className="field-row">
        <label className="field">
          <span>Status</span>
          <select
            value={selected.status}
            onChange={(e) =>
              setStatus(selected.id, e.target.value as ItemStatus)
            }
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select
            value={selected.priority}
            onChange={(e) =>
              setPriority(selected.id, e.target.value as Priority)
            }
          >
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Owner</span>
          <input
            value={selected.owner}
            onChange={(e) =>
              updateItem(selected.id, { owner: e.target.value })
            }
          />
        </label>
        <label className="field">
          <span>Due date</span>
          <input
            type="date"
            value={selected.dueDate ?? ''}
            onChange={(e) =>
              updateItem(selected.id, {
                dueDate: e.target.value || null,
              })
            }
          />
        </label>
      </div>

      <section className="block">
        <h3>Place in structure</h3>
        <p className="muted path-line">
          {path.map((p) => p.title).join(' → ')}
        </p>
        {parent && (
          <button
            type="button"
            className="btn-linkish"
            onClick={() => enter(parent.id)}
          >
            Parent: {parent.title}
          </button>
        )}
        <div className="inline-form">
          <select
            value={parentPick}
            onChange={(e) => setParentPick(e.target.value)}
          >
            <option value="">Move under…</option>
            {otherItems.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            disabled={!parentPick}
            onClick={() => {
              if (parentPick) {
                moveItem(selected.id, parentPick)
                setParentPick('')
              }
            }}
          >
            Move
          </button>
        </div>
      </section>

      <section className="block">
        <div className="block-head">
          <h3>Inside this item ({kids.length})</h3>
          <button type="button" className="btn-primary sm" onClick={onAddChild}>
            + Add
          </button>
        </div>
        {kids.length === 0 ? (
          <p className="muted">No children yet — add a connected item.</p>
        ) : (
          <ul className="mini-list">
            {kids.map((k) => (
              <li key={k.id}>
                <button
                  type="button"
                  className="mini-item"
                  onClick={() => store.select(k.id)}
                  onDoubleClick={() => enter(k.id)}
                >
                  <span
                    className="dot"
                    style={{ background: STATUS_META[k.status].color }}
                  />
                  <span>{k.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="block">
        <h3>Dependencies (must finish first)</h3>
        {selected.dependsOn.length === 0 ? (
          <p className="muted">None — not blocked by other items.</p>
        ) : (
          <ul className="mini-list">
            {selected.dependsOn.map((id) => {
              const d = getItem(items, id)
              if (!d) return null
              const open = d.status !== 'complete'
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`mini-item ${open ? 'warn' : ''}`}
                    onClick={() => {
                      store.select(id)
                      if (d.parentId) store.setFocusId(d.parentId)
                    }}
                  >
                    <span
                      className="dot"
                      style={{ background: STATUS_META[d.status].color }}
                    />
                    <span>
                      {d.title}
                      {open ? ' (open)' : ' (done)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-x"
                    onClick={() => toggleDependency(selected.id, id)}
                    aria-label="Remove dependency"
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="inline-form">
          <select
            value={depPick}
            onChange={(e) => setDepPick(e.target.value)}
          >
            <option value="">Depends on…</option>
            {otherItems.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            disabled={!depPick}
            onClick={() => {
              if (depPick) {
                toggleDependency(selected.id, depPick)
                setDepPick('')
              }
            }}
          >
            Add
          </button>
        </div>
      </section>

      <section className="block">
        <h3>Related items</h3>
        {selected.relatedTo.length === 0 ? (
          <p className="muted">No soft links yet.</p>
        ) : (
          <ul className="mini-list">
            {selected.relatedTo.map((id) => {
              const d = getItem(items, id)
              if (!d) return null
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="mini-item"
                    onClick={() => store.select(id)}
                  >
                    <span
                      className="dot"
                      style={{ background: STATUS_META[d.status].color }}
                    />
                    <span>{d.title}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-x"
                    onClick={() => toggleRelated(selected.id, id)}
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="inline-form">
          <select
            value={relPick}
            onChange={(e) => setRelPick(e.target.value)}
          >
            <option value="">Related to…</option>
            {otherItems.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            disabled={!relPick}
            onClick={() => {
              if (relPick) {
                toggleRelated(selected.id, relPick)
                setRelPick('')
              }
            }}
          >
            Add
          </button>
        </div>
      </section>

      <section className="block asana-block">
        <h3>Asana process &amp; procedure</h3>
        <p className="muted tiny">
          TaskWheel is the picture. Asana holds the documented process. Paste a
          task or project link from Asana so this item opens the right playbook.
        </p>
        {(selected.asanaLinks ?? []).length === 0 ? (
          <p className="muted">No Asana process linked yet.</p>
        ) : (
          <ul className="mini-list">
            {(selected.asanaLinks ?? []).map((a) => (
              <li key={a.id}>
                <a
                  className="mini-item link asana-item"
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="asana-kind">
                    {asanaKindLabel(a.kind)}
                  </span>
                  <span className="asana-title-line">
                    <span>{a.title}</span>
                    {a.note ? (
                      <span className="asana-note">{a.note}</span>
                    ) : null}
                  </span>
                </a>
                <button
                  type="button"
                  className="btn-x"
                  onClick={() => removeAsanaLink(selected.id, a.id)}
                  aria-label={`Remove ${a.title}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="inline-form stacked">
          <input
            placeholder="Title (e.g. Magnificent 7 appointment process)"
            value={asanaTitle}
            onChange={(e) => setAsanaTitle(e.target.value)}
          />
          <input
            placeholder="Paste Asana URL…"
            value={asanaUrl}
            onChange={(e) => {
              setAsanaUrl(e.target.value)
              setAsanaError('')
            }}
          />
          <select
            value={asanaKind}
            onChange={(e) => setAsanaKind(e.target.value as AsanaKind)}
          >
            {ASANA_KIND_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} — {o.hint}
              </option>
            ))}
          </select>
          <input
            placeholder="Optional note (section name, owner…)"
            value={asanaNote}
            onChange={(e) => setAsanaNote(e.target.value)}
          />
          {asanaError && <p className="field-error">{asanaError}</p>}
          <button
            type="button"
            className="btn-primary sm"
            disabled={!asanaUrl.trim()}
            onClick={() => {
              if (!isAsanaUrl(asanaUrl.trim())) {
                setAsanaError(
                  'That does not look like an Asana link. Copy the URL from the browser address bar on the task or project.',
                )
                return
              }
              const added = addAsanaLink(
                selected.id,
                asanaUrl.trim(),
                asanaTitle.trim() || selected.title,
                asanaKind,
                asanaNote.trim() || undefined,
              )
              if (!added) {
                setAsanaError('Could not save that Asana link.')
                return
              }
              setAsanaUrl('')
              setAsanaTitle('')
              setAsanaNote('')
              setAsanaError('')
              setAsanaKind('process')
            }}
          >
            Link Asana process
          </button>
        </div>
      </section>

      <section className="block">
        <h3>Other links</h3>
        <ul className="mini-list">
          {selected.links.map((l) => (
            <li key={l.id}>
              <a
                className="mini-item link"
                href={l.url}
                target="_blank"
                rel="noreferrer"
              >
                {l.label}
              </a>
              <button
                type="button"
                className="btn-x"
                onClick={() => removeLink(selected.id, l.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <div className="inline-form stacked">
          <input
            placeholder="Label"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
          />
          <input
            placeholder="https://…"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            disabled={!linkUrl.trim()}
            onClick={() => {
              addLink(selected.id, linkLabel, linkUrl.trim())
              setLinkLabel('')
              setLinkUrl('')
            }}
          >
            Add link
          </button>
        </div>
      </section>

      <section className="block">
        <h3>Attachments (references)</h3>
        <p className="muted tiny">
          V1 stores names and paths/URLs — files stay where they already live.
        </p>
        <ul className="mini-list">
          {selected.attachments.map((a) => (
            <li key={a.id}>
              <span className="mini-item">
                {a.name}
                {a.ref ? ` — ${a.ref}` : ''}
              </span>
              <button
                type="button"
                className="btn-x"
                onClick={() => removeAttachment(selected.id, a.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <div className="inline-form stacked">
          <input
            placeholder="Name"
            value={attName}
            onChange={(e) => setAttName(e.target.value)}
          />
          <input
            placeholder="Path or URL"
            value={attRef}
            onChange={(e) => setAttRef(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            disabled={!attName.trim() && !attRef.trim()}
            onClick={() => {
              addAttachment(selected.id, attName.trim(), attRef.trim())
              setAttName('')
              setAttRef('')
            }}
          >
            Add attachment
          </button>
        </div>
      </section>

      <footer className="detail-foot">
        <button type="button" className="btn-danger" onClick={onDelete}>
          Delete item
        </button>
        <p className="muted tiny">
          Updated {new Date(selected.updatedAt).toLocaleString()}
        </p>
      </footer>
    </aside>
  )
}
