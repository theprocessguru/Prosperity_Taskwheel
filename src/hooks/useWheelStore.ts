import { useCallback, useEffect, useMemo, useState } from 'react'
import { SEED_ITEMS, STORAGE_KEY } from '../data/seed'
import {
  cloneSubtreeWithNewIds,
  extractSubtree,
  reattachSubtree,
  type ClipboardEntry,
} from '../lib/clipboard'
import {
  childrenOf,
  getItem,
  hyperfocusSuggestions,
  isDescendantOf,
  moveIdBefore,
  newId,
  orderedNextItems,
  pathToItem,
  searchItems,
  stamp,
} from '../lib/tree'
import type {
  AsanaKind,
  AsanaProcessLink,
  ItemAttachment,
  ItemLink,
  ItemStatus,
  Priority,
  WheelItem,
} from '../types'
import {
  HYPERFOCUS_MAX,
  STATUS_ADVANCE,
  STATUS_RETREAT,
} from '../types'
import { buildAsanaLink } from '../lib/asana'

function migrateItem(raw: Partial<WheelItem> & { id: string }): WheelItem {
  return {
    id: raw.id,
    parentId: raw.parentId ?? null,
    title: raw.title ?? 'Untitled',
    description: raw.description ?? '',
    notes: raw.notes ?? '',
    status: raw.status ?? 'idea',
    priority: raw.priority ?? 'medium',
    dueDate: raw.dueDate ?? null,
    owner: raw.owner ?? 'Steve',
    links: raw.links ?? [],
    attachments: raw.attachments ?? [],
    asanaLinks: raw.asanaLinks ?? [],
    dependsOn: raw.dependsOn ?? [],
    relatedTo: raw.relatedTo ?? [],
    order: raw.order ?? 0,
    createdAt: raw.createdAt ?? stamp(),
    updatedAt: raw.updatedAt ?? stamp(),
  }
}

function load(): WheelItem[] {
  try {
    // Prefer v3; fall back to v2 map if present
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem('prosperity-taskwheel-v2')
    if (!raw) return structuredClone(SEED_ITEMS)
    const parsed = JSON.parse(raw) as Partial<WheelItem>[]
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return structuredClone(SEED_ITEMS)
    }
    return parsed
      .filter((i): i is Partial<WheelItem> & { id: string } => !!i?.id)
      .map(migrateItem)
  } catch {
    return structuredClone(SEED_ITEMS)
  }
}

const CLIPBOARD_KEY = 'prosperity-taskwheel-clipboard-v1'
const HYPERFOCUS_KEY = 'prosperity-taskwheel-hyperfocus-v1'
const NEXT_ORDER_KEY = 'prosperity-taskwheel-next-order-v1'

function loadClipboard(): ClipboardEntry[] {
  try {
    const raw = localStorage.getItem(CLIPBOARD_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ClipboardEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadHyperfocus(): string[] {
  try {
    const raw = localStorage.getItem(HYPERFOCUS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed.slice(0, HYPERFOCUS_MAX) : []
  } catch {
    return []
  }
}

function loadNextOrder(): string[] {
  try {
    const raw = localStorage.getItem(NEXT_ORDER_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function useWheelStore() {
  const [items, setItems] = useState<WheelItem[]>(load)
  const [clipboard, setClipboard] = useState<ClipboardEntry[]>(loadClipboard)
  const [hyperfocusIds, setHyperfocusIds] =
    useState<string[]>(loadHyperfocus)
  const [nextOrderIds, setNextOrderIds] = useState<string[]>(loadNextOrder)
  const [focusId, setFocusId] = useState<string>(() => {
    const roots = load().filter((i) => i.parentId === null)
    return roots[0]?.id ?? 'root'
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(clipboard))
  }, [clipboard])

  useEffect(() => {
    localStorage.setItem(HYPERFOCUS_KEY, JSON.stringify(hyperfocusIds))
  }, [hyperfocusIds])

  useEffect(() => {
    localStorage.setItem(NEXT_ORDER_KEY, JSON.stringify(nextOrderIds))
  }, [nextOrderIds])

  const focus = getItem(items, focusId)
  const selected = getItem(items, selectedId ?? focusId)
  const children = useMemo(
    () => childrenOf(items, focusId),
    [items, focusId],
  )
  const breadcrumb = useMemo(
    () => pathToItem(items, focusId),
    [items, focusId],
  )

  const enter = useCallback((id: string) => {
    setFocusId(id)
    setSelectedId(id)
  }, [])

  const goUp = useCallback(() => {
    const current = getItem(items, focusId)
    if (current?.parentId) {
      setFocusId(current.parentId)
      setSelectedId(current.parentId)
    }
  }, [items, focusId])

  const goToRoot = useCallback(() => {
    const root = items.find((i) => i.parentId === null)
    if (root) {
      setFocusId(root.id)
      setSelectedId(root.id)
    }
  }, [items])

  const select = useCallback((id: string) => {
    setSelectedId(id)
  }, [])

  const updateItem = useCallback(
    (id: string, patch: Partial<WheelItem>) => {
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                ...patch,
                id: i.id,
                updatedAt: stamp(),
              }
            : i,
        ),
      )
    },
    [],
  )

  const addChild = useCallback(
    (
      parentId: string,
      title = 'New item',
      status: ItemStatus = 'idea',
    ): string => {
      const siblings = childrenOf(items, parentId)
      const id = newId()
      const now = stamp()
      const node: WheelItem = {
        id,
        parentId,
        title,
        description: '',
        notes: '',
        status,
        priority: 'medium',
        dueDate: null,
        owner: 'Steve',
        links: [],
        attachments: [],
        asanaLinks: [],
        dependsOn: [],
        relatedTo: [],
        order: siblings.length,
        createdAt: now,
        updatedAt: now,
      }
      setItems((prev) => [...prev, node])
      setSelectedId(id)
      return id
    },
    [items],
  )

  /**
   * Lightning: create many circles under parentId from a list of titles.
   * Returns the new root ids in order.
   */
  const addChildrenFromList = useCallback(
    (
      parentId: string,
      titles: string[],
      status: ItemStatus = 'idea',
    ): string[] => {
      const cleaned = titles.map((t) => t.trim()).filter(Boolean)
      if (cleaned.length === 0) return []

      const now = stamp()
      const siblings = childrenOf(items, parentId)
      let order = siblings.length
      const created: WheelItem[] = []
      const ids: string[] = []

      for (const title of cleaned) {
        const id = newId()
        ids.push(id)
        created.push({
          id,
          parentId,
          title,
          description: '',
          notes: '',
          status,
          priority: 'medium',
          dueDate: null,
          owner: 'Steve',
          links: [],
          attachments: [],
          asanaLinks: [],
          dependsOn: [],
          relatedTo: [],
          order,
          createdAt: now,
          updatedAt: now,
        })
        order += 1
      }

      setItems((prev) => [...prev, ...created])
      if (ids[0]) setSelectedId(ids[0])
      return ids
    },
    [items],
  )

  const addRoot = useCallback((title = 'New central subject'): string => {
    const id = newId()
    const now = stamp()
    const node: WheelItem = {
      id,
      parentId: null,
      title,
      description: '',
      notes: '',
      status: 'idea',
      priority: 'high',
      dueDate: null,
      owner: 'Steve',
      links: [],
      attachments: [],
      asanaLinks: [],
      dependsOn: [],
      relatedTo: [],
      order: 0,
      createdAt: now,
      updatedAt: now,
    }
    setItems((prev) => [...prev, node])
    setFocusId(id)
    setSelectedId(id)
    return id
  }, [])

  const removeItem = useCallback(
    (id: string) => {
      const target = getItem(items, id)
      if (!target || target.parentId === null) {
        // Don't delete the only root without reparenting — block root delete if sole root
        const roots = items.filter((i) => i.parentId === null)
        if (target?.parentId === null && roots.length <= 1) return false
      }

      const toRemove = new Set<string>()
      const collect = (nid: string) => {
        toRemove.add(nid)
        for (const c of items.filter((i) => i.parentId === nid)) {
          collect(c.id)
        }
      }
      collect(id)

      setItems((prev) =>
        prev
          .filter((i) => !toRemove.has(i.id))
          .map((i) => ({
            ...i,
            dependsOn: i.dependsOn.filter((d) => !toRemove.has(d)),
            relatedTo: i.relatedTo.filter((d) => !toRemove.has(d)),
          })),
      )

      if (toRemove.has(focusId)) {
        const parent = target?.parentId
        const fallback =
          parent ?? items.find((i) => i.parentId === null && i.id !== id)?.id
        if (fallback) {
          setFocusId(fallback)
          setSelectedId(fallback)
        }
      } else if (selectedId && toRemove.has(selectedId)) {
        setSelectedId(focusId)
      }
      return true
    },
    [items, focusId, selectedId],
  )

  /**
   * Move item under a new parent (or reorder among siblings).
   * Prevents cycles: cannot move under own descendant.
   */
  const moveItem = useCallback(
    (id: string, newParentId: string | null, beforeId?: string | null) => {
      setItems((prev) => {
        const moving = getItem(prev, id)
        if (!moving) return prev
        if (newParentId && isDescendantOf(prev, newParentId, id)) return prev
        if (newParentId === id) return prev

        // Detach and reinsert with new order among new siblings
        const without = prev.filter((i) => i.id !== id)
        const siblings = childrenOf(without, newParentId).filter(
          (s) => s.id !== id,
        )
        let insertAt = siblings.length
        if (beforeId) {
          const idx = siblings.findIndex((s) => s.id === beforeId)
          if (idx >= 0) insertAt = idx
        }

        const moved: WheelItem = {
          ...moving,
          parentId: newParentId,
          order: insertAt,
          updatedAt: stamp(),
        }

        const reorderedSiblings = [
          ...siblings.slice(0, insertAt),
          moved,
          ...siblings.slice(insertAt),
        ].map((s, order) => ({ ...s, order, updatedAt: stamp() }))

        const siblingIds = new Set(reorderedSiblings.map((s) => s.id))
        const rest = without.filter((i) => !siblingIds.has(i.id))
        return [...rest, ...reorderedSiblings]
      })
    },
    [],
  )

  /**
   * Clock-order among siblings. Target’s current slot becomes the
   * moving circle’s place (1 = 12 o’clock). Same parent throughout.
   */
  const reorderSiblings = useCallback((movingId: string, targetId: string) => {
    setItems((prev) => {
      const moving = getItem(prev, movingId)
      const target = getItem(prev, targetId)
      if (!moving || !target) return prev
      if (moving.parentId !== target.parentId) return prev
      if (movingId === targetId) return prev

      const siblings = childrenOf(prev, moving.parentId)
      const from = siblings.findIndex((s) => s.id === movingId)
      const to = siblings.findIndex((s) => s.id === targetId)
      if (from < 0 || to < 0 || from === to) return prev

      const nextSibs = [...siblings]
      const [item] = nextSibs.splice(from, 1)
      nextSibs.splice(to, 0, item)

      const reordered = nextSibs.map((s, order) => ({
        ...s,
        order,
        updatedAt: stamp(),
      }))
      const ids = new Set(reordered.map((s) => s.id))
      return [...prev.filter((i) => !ids.has(i.id)), ...reordered]
    })
  }, [])

  const setStatus = useCallback(
    (id: string, status: ItemStatus) => updateItem(id, { status }),
    [updateItem],
  )

  /** One-click forward along the main progression path */
  const advanceStatus = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        const next = STATUS_ADVANCE[i.status]
        if (next === i.status) return i
        return { ...i, status: next, updatedAt: stamp() }
      }),
    )
  }, [])

  /** One-click step back on the progression path */
  const retreatStatus = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        const prevStatus = STATUS_RETREAT[i.status]
        if (prevStatus === i.status) return i
        return { ...i, status: prevStatus, updatedAt: stamp() }
      }),
    )
  }, [])

  const setPriority = useCallback(
    (id: string, priority: Priority) => updateItem(id, { priority }),
    [updateItem],
  )

  const toggleHyperfocus = useCallback((id: string) => {
    setHyperfocusIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= HYPERFOCUS_MAX) {
        // Drop the oldest pin, add the new one
        return [...prev.slice(1), id]
      }
      return [...prev, id]
    })
  }, [])

  const setHyperfocusSlot = useCallback((index: number, id: string | null) => {
    setHyperfocusIds((prev) => {
      const next = [...prev]
      if (id === null) {
        next.splice(index, 1)
        return next
      }
      // Remove if already pinned elsewhere
      const without = next.filter((x) => x !== id)
      without.splice(Math.min(index, without.length), 0, id)
      return without.slice(0, HYPERFOCUS_MAX)
    })
  }, [])

  const clearHyperfocus = useCallback(() => {
    setHyperfocusIds([])
  }, [])

  /** Fill empty Hyperfocus slots from ranked “what next” */
  const fillHyperfocus = useCallback(() => {
    setHyperfocusIds((prev) => {
      const suggestions = hyperfocusSuggestions(items, prev, HYPERFOCUS_MAX)
      const next = [...prev]
      for (const s of suggestions) {
        if (next.length >= HYPERFOCUS_MAX) break
        if (!next.includes(s.id)) next.push(s.id)
      }
      return next.slice(0, HYPERFOCUS_MAX)
    })
  }, [items])

  const toggleDependency = useCallback((id: string, depId: string) => {
    if (id === depId) return
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        const has = i.dependsOn.includes(depId)
        return {
          ...i,
          dependsOn: has
            ? i.dependsOn.filter((d) => d !== depId)
            : [...i.dependsOn, depId],
          updatedAt: stamp(),
        }
      }),
    )
  }, [])

  const toggleRelated = useCallback((id: string, relId: string) => {
    if (id === relId) return
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        const has = i.relatedTo.includes(relId)
        return {
          ...i,
          relatedTo: has
            ? i.relatedTo.filter((d) => d !== relId)
            : [...i.relatedTo, relId],
          updatedAt: stamp(),
        }
      }),
    )
  }, [])

  const addLink = useCallback((id: string, label: string, url: string) => {
    const link: ItemLink = { id: newId(), label: label || url, url }
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, links: [...i.links, link], updatedAt: stamp() }
          : i,
      ),
    )
  }, [])

  const removeLink = useCallback((id: string, linkId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              links: i.links.filter((l) => l.id !== linkId),
              updatedAt: stamp(),
            }
          : i,
      ),
    )
  }, [])

  const addAttachment = useCallback(
    (id: string, name: string, ref: string, note?: string) => {
      const att: ItemAttachment = {
        id: newId(),
        name: name || ref,
        ref,
        note,
      }
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                attachments: [...i.attachments, att],
                updatedAt: stamp(),
              }
            : i,
        ),
      )
    },
    [],
  )

  const removeAttachment = useCallback((id: string, attId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              attachments: i.attachments.filter((a) => a.id !== attId),
              updatedAt: stamp(),
            }
          : i,
      ),
    )
  }, [])

  /**
   * Attach a documented Asana process/procedure to a wheel item.
   * Returns null if the URL is not a valid Asana link.
   */
  const addAsanaLink = useCallback(
    (
      id: string,
      url: string,
      title: string,
      kind?: AsanaKind,
      note?: string,
    ): AsanaProcessLink | null => {
      const link = buildAsanaLink(url, title, kind, note)
      if (!link) return null
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                asanaLinks: [...(i.asanaLinks ?? []), link],
                updatedAt: stamp(),
              }
            : i,
        ),
      )
      return link
    },
    [],
  )

  const removeAsanaLink = useCallback((id: string, linkId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              asanaLinks: (i.asanaLinks ?? []).filter((l) => l.id !== linkId),
              updatedAt: stamp(),
            }
          : i,
      ),
    )
  }, [])

  const updateAsanaLink = useCallback(
    (
      id: string,
      linkId: string,
      patch: Partial<Pick<AsanaProcessLink, 'title' | 'kind' | 'note'>>,
    ) => {
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                asanaLinks: (i.asanaLinks ?? []).map((l) =>
                  l.id === linkId ? { ...l, ...patch } : l,
                ),
                updatedAt: stamp(),
              }
            : i,
        ),
      )
    },
    [],
  )

  const resetSeed = useCallback(() => {
    const seed = structuredClone(SEED_ITEMS)
    setItems(seed)
    setFocusId(seed.find((i) => i.parentId === null)?.id ?? 'root')
    setSelectedId(null)
  }, [])

  /**
   * Cut: park the circle (and everything under it) on the clipboard tray.
   * Removed from the map until you paste it somewhere.
   */
  const cutToClipboard = useCallback(
    (id: string): boolean => {
      const target = getItem(items, id)
      if (!target) return false
      if (target.parentId === null) {
        const roots = items.filter((i) => i.parentId === null)
        if (roots.length <= 1) return false
      }

      const subtree = extractSubtree(items, id)
      if (!subtree || subtree.length === 0) return false

      const toRemove = new Set(subtree.map((n) => n.id))
      setItems((prev) =>
        prev
          .filter((i) => !toRemove.has(i.id))
          .map((i) => ({
            ...i,
            dependsOn: i.dependsOn.filter((d) => !toRemove.has(d)),
            relatedTo: i.relatedTo.filter((d) => !toRemove.has(d)),
          })),
      )

      const entry: ClipboardEntry = {
        id: newId(),
        mode: 'cut',
        title: target.title,
        nodes: subtree,
        parkedAt: stamp(),
      }
      setClipboard((prev) => [entry, ...prev])

      if (toRemove.has(focusId)) {
        const parent = target.parentId
        const fallback =
          parent ??
          items.find((i) => i.parentId === null && !toRemove.has(i.id))?.id
        if (fallback) {
          setFocusId(fallback)
          setSelectedId(fallback)
        }
      } else if (selectedId && toRemove.has(selectedId)) {
        setSelectedId(focusId)
      }
      return true
    },
    [items, focusId, selectedId],
  )

  /** Copy: park a clone of the circle (and children) — original stays put. */
  const copyToClipboard = useCallback(
    (id: string): boolean => {
      const target = getItem(items, id)
      if (!target) return false
      const subtree = extractSubtree(items, id)
      if (!subtree || subtree.length === 0) return false

      const entry: ClipboardEntry = {
        id: newId(),
        mode: 'copy',
        title: target.title,
        nodes: subtree,
        parkedAt: stamp(),
      }
      setClipboard((prev) => [entry, ...prev])
      return true
    },
    [items],
  )

  /**
   * Paste the top clipboard entry under parentId.
   * Cut entries keep IDs; copy entries get new IDs.
   * Removes the entry from the tray after paste.
   */
  const pasteFromClipboard = useCallback(
    (parentId: string, entryId?: string): string | null => {
      if (clipboard.length === 0) return null
      const entry = entryId
        ? clipboard.find((e) => e.id === entryId)
        : clipboard[0]
      if (!entry) return null

      // Cannot paste under something inside a cut subtree (already removed)
      // Cannot paste as child of self for cut
      if (entry.mode === 'cut') {
        const rootId = entry.nodes[0]?.id
        if (rootId && (parentId === rootId || isDescendantOf(entry.nodes, parentId, rootId))) {
          // parentId is only on the live map — entry.nodes not in map; skip cycle check on map
        }
        if (rootId === parentId) return null
      }

      const siblings = childrenOf(items, parentId)
      const orderStart = siblings.length
      let inserted: WheelItem[]

      if (entry.mode === 'cut') {
        // Ensure IDs not already on the map
        const existing = new Set(items.map((i) => i.id))
        if (entry.nodes.some((n) => existing.has(n.id))) {
          // Fallback: treat as copy if IDs clash
          inserted = cloneSubtreeWithNewIds(entry.nodes, parentId)
          inserted = inserted.map((n, i) =>
            i === 0 ? { ...n, order: orderStart } : n,
          )
        } else {
          inserted = reattachSubtree(entry.nodes, parentId, orderStart)
        }
      } else {
        inserted = cloneSubtreeWithNewIds(entry.nodes, parentId)
        if (inserted[0]) {
          inserted[0] = { ...inserted[0], order: orderStart }
        }
      }

      // Re-order sibling orders for root of insert only
      setItems((prev) => {
        const withoutClash = prev.filter(
          (i) => !inserted.some((n) => n.id === i.id),
        )
        return [...withoutClash, ...inserted]
      })
      setClipboard((prev) => prev.filter((e) => e.id !== entry.id))

      const newRootId = inserted[0]?.id ?? null
      if (newRootId) setSelectedId(newRootId)
      return newRootId
    },
    [clipboard, items],
  )

  const removeFromClipboard = useCallback((entryId: string) => {
    setClipboard((prev) => {
      const entry = prev.find((e) => e.id === entryId)
      // If it was a cut, discarding would lose the circle — re-home under root
      if (entry?.mode === 'cut' && entry.nodes[0]) {
        const root =
          items.find((i) => i.parentId === null)?.id ?? null
        if (root) {
          const orderStart = childrenOf(items, root).length
          const inserted = reattachSubtree(entry.nodes, root, orderStart)
          setItems((prevItems) => {
            const existing = new Set(prevItems.map((i) => i.id))
            if (inserted.some((n) => existing.has(n.id))) {
              return [
                ...prevItems,
                ...cloneSubtreeWithNewIds(entry.nodes, root).map((n, i) =>
                  i === 0 ? { ...n, order: orderStart } : n,
                ),
              ]
            }
            return [...prevItems, ...inserted]
          })
        }
      }
      return prev.filter((e) => e.id !== entryId)
    })
  }, [items])

  const clearClipboard = useCallback(() => {
    // Restore any cut items to the current root so nothing is lost
    setClipboard((prev) => {
      const cuts = prev.filter((e) => e.mode === 'cut')
      if (cuts.length > 0) {
        const root = items.find((i) => i.parentId === null)?.id ?? null
        if (root) {
          setItems((prevItems) => {
            let next = [...prevItems]
            let order = childrenOf(next, root).length
            for (const entry of cuts) {
              const existing = new Set(next.map((i) => i.id))
              if (entry.nodes.some((n) => existing.has(n.id))) {
                const cloned = cloneSubtreeWithNewIds(entry.nodes, root)
                if (cloned[0]) cloned[0] = { ...cloned[0], order }
                next = [...next, ...cloned]
              } else {
                const attached = reattachSubtree(entry.nodes, root, order)
                next = [...next, ...attached]
              }
              order += 1
            }
            return next
          })
        }
      }
      return []
    })
  }, [items])

  /**
   * Drag-reorder “What needs doing next”.
   * Pass the full current visible id list after a drag so order sticks.
   */
  const setNextOrder = useCallback((orderedIds: string[]) => {
    setNextOrderIds(orderedIds)
  }, [])

  const reorderNextItem = useCallback(
    (fromId: string, beforeId: string | null) => {
      setNextOrderIds((prev) => {
        // Seed with current visible order if first time dragging
        const visible = orderedNextItems(items, prev, 12).map((i) => i.id)
        const base = prev.length > 0 ? prev : visible
        // Ensure all currently visible ids are in the base list
        const merged = [...base]
        for (const id of visible) {
          if (!merged.includes(id)) merged.push(id)
        }
        return moveIdBefore(merged, fromId, beforeId)
      })
    },
    [items],
  )

  const resetNextOrder = useCallback(() => {
    setNextOrderIds([])
  }, [])

  const find = useCallback(
    (query: string) => searchItems(items, query),
    [items],
  )

  const roots = useMemo(
    () => items.filter((i) => i.parentId === null),
    [items],
  )

  // Drop hyperfocus pins that no longer exist
  const liveHyperfocusIds = useMemo(
    () => hyperfocusIds.filter((id) => items.some((i) => i.id === id)),
    [hyperfocusIds, items],
  )

  const nextItems = useMemo(
    () => orderedNextItems(items, nextOrderIds, 12),
    [items, nextOrderIds],
  )

  const hasCustomNextOrder = nextOrderIds.length > 0

  return {
    items,
    roots,
    clipboard,
    hyperfocusIds: liveHyperfocusIds,
    nextItems,
    hasCustomNextOrder,
    setNextOrder,
    reorderNextItem,
    resetNextOrder,
    focusId,
    focus,
    selectedId: selectedId ?? focusId,
    selected,
    children,
    breadcrumb,
    enter,
    goUp,
    goToRoot,
    select,
    updateItem,
    addChild,
    addChildrenFromList,
    addRoot,
    removeItem,
    moveItem,
    reorderSiblings,
    setStatus,
    advanceStatus,
    retreatStatus,
    setPriority,
    toggleHyperfocus,
    setHyperfocusSlot,
    clearHyperfocus,
    fillHyperfocus,
    toggleDependency,
    toggleRelated,
    addLink,
    removeLink,
    addAttachment,
    removeAttachment,
    addAsanaLink,
    removeAsanaLink,
    updateAsanaLink,
    cutToClipboard,
    copyToClipboard,
    pasteFromClipboard,
    removeFromClipboard,
    clearClipboard,
    resetSeed,
    find,
    setFocusId,
  }
}

export type WheelStore = ReturnType<typeof useWheelStore>
