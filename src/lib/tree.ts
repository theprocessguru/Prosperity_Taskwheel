import type { ItemStatus, WheelItem } from '../types'

export interface ItemProgress {
  /** 0–100 roll-up */
  percent: number
  /** Leaf nodes under this item (or self if leaf) */
  leaves: number
  /** Leaves that are complete */
  leavesDone: number
  hasChildren: boolean
}

export function childrenOf(
  items: WheelItem[],
  parentId: string | null,
): WheelItem[] {
  return items
    .filter((i) => i.parentId === parentId)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
}

export function getItem(
  items: WheelItem[],
  id: string | null | undefined,
): WheelItem | undefined {
  if (!id) return undefined
  return items.find((i) => i.id === id)
}

/** Path from root → item (inclusive), for breadcrumbs */
export function pathToItem(
  items: WheelItem[],
  id: string,
): WheelItem[] {
  const path: WheelItem[] = []
  let current = getItem(items, id)
  const guard = new Set<string>()
  while (current && !guard.has(current.id)) {
    guard.add(current.id)
    path.unshift(current)
    current = current.parentId
      ? getItem(items, current.parentId)
      : undefined
  }
  return path
}

export function isDescendantOf(
  items: WheelItem[],
  nodeId: string,
  ancestorId: string,
): boolean {
  if (nodeId === ancestorId) return true
  let current = getItem(items, nodeId)
  const guard = new Set<string>()
  while (current?.parentId && !guard.has(current.id)) {
    guard.add(current.id)
    if (current.parentId === ancestorId) return true
    current = getItem(items, current.parentId)
  }
  return false
}

/** Incomplete dependency titles for an item */
export function blockedBy(
  items: WheelItem[],
  item: WheelItem,
): WheelItem[] {
  return item.dependsOn
    .map((id) => getItem(items, id))
    .filter((d): d is WheelItem => !!d && d.status !== 'complete')
}

export function isBlocked(items: WheelItem[], item: WheelItem): boolean {
  return blockedBy(items, item).length > 0
}

export function countOpenDescendants(
  items: WheelItem[],
  id: string,
): number {
  const kids = childrenOf(items, id)
  let n = 0
  for (const k of kids) {
    if (k.status !== 'complete') n += 1
    n += countOpenDescendants(items, k.id)
  }
  return n
}

/**
 * Progress for a circle — only completed *task* circles count.
 * A task is a leaf (no circles under it). Idea / Planned / In progress
 * are 0 until marked Complete. Parents roll up:
 *   completed descendant tasks / all descendant tasks.
 */
export function itemProgress(
  items: WheelItem[],
  id: string,
): ItemProgress {
  const node = getItem(items, id)
  if (!node) {
    return { percent: 0, leaves: 0, leavesDone: 0, hasChildren: false }
  }
  const kids = childrenOf(items, id)
  if (kids.length === 0) {
    const done = node.status === 'complete' ? 1 : 0
    return {
      percent: done * 100,
      leaves: 1,
      leavesDone: done,
      hasChildren: false,
    }
  }
  let leaves = 0
  let leavesDone = 0
  for (const k of kids) {
    const p = itemProgress(items, k.id)
    leaves += p.leaves
    leavesDone += p.leavesDone
  }
  const percent =
    leaves === 0 ? 0 : Math.round((leavesDone / leaves) * 100)
  return { percent, leaves, leavesDone, hasChildren: true }
}

/** SVG arc path for a progress ring (0–100), drawn clockwise from top */
export function progressArcPath(
  cx: number,
  cy: number,
  r: number,
  percent: number,
): string {
  const p = Math.max(0, Math.min(100, percent))
  if (p <= 0) return ''
  if (p >= 100) {
    // Full circle as two arcs
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
    ].join(' ')
  }
  const angle = (p / 100) * 360
  const start = polarPoint(cx, cy, r, -90)
  const end = polarPoint(cx, cy, r, -90 + angle)
  const large = angle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`
}

function polarPoint(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

/**
 * Hyperfocus candidates: open, not blocked (unless waiting),
 * ranked by status urgency + priority + due date.
 * Prefer items already pinned when re-ranking.
 */
export function hyperfocusSuggestions(
  items: WheelItem[],
  pinnedIds: string[],
  limit = 3,
): WheelItem[] {
  const pinned = pinnedIds
    .map((id) => getItem(items, id))
    .filter((i): i is WheelItem => !!i && i.status !== 'complete')

  const ranked = nextActionItems(items)
  const out: WheelItem[] = []
  const seen = new Set<string>()
  for (const p of pinned) {
    if (out.length >= limit) break
    out.push(p)
    seen.add(p.id)
  }
  for (const r of ranked) {
    if (out.length >= limit) break
    if (seen.has(r.id)) continue
    out.push(r)
    seen.add(r.id)
  }
  return out
}

export function searchItems(
  items: WheelItem[],
  query: string,
): WheelItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return items.filter((i) => {
    const hay = [
      i.title,
      i.description,
      i.notes,
      i.owner,
      i.status,
      ...i.links.map((l) => `${l.label} ${l.url}`),
      ...i.attachments.map((a) => `${a.name} ${a.ref} ${a.note ?? ''}`),
      ...(i.asanaLinks ?? []).map(
        (a) => `${a.title} ${a.url} ${a.kind} ${a.note ?? ''} asana`,
      ),
    ]
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })
}

export function nextActionItems(items: WheelItem[], limit = 12): WheelItem[] {
  const rank: Record<ItemStatus, number> = {
    in_progress: 0,
    waiting: 1,
    to_decide: 2,
    planned: 3,
    idea: 4,
    on_hold: 5,
    complete: 9,
  }
  return items
    .filter((i) => i.status !== 'complete' && i.parentId !== null)
    .filter((i) => !isBlocked(items, i) || i.status === 'waiting')
    .sort((a, b) => {
      const rs = rank[a.status] - rank[b.status]
      if (rs !== 0) return rs
      const pr =
        (a.priority === 'critical' ? 0 : a.priority === 'high' ? 1 : a.priority === 'medium' ? 2 : 3) -
        (b.priority === 'critical' ? 0 : b.priority === 'high' ? 1 : b.priority === 'medium' ? 2 : 3)
      if (pr !== 0) return pr
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return a.title.localeCompare(b.title)
    })
    .slice(0, limit)
}

/**
 * Apply Steve’s manual drag order on top of the ranked “what next” pool.
 * - Manual ids that are still open come first (in saved order)
 * - Any new open items not yet ordered are appended by auto-rank
 */
export function orderedNextItems(
  items: WheelItem[],
  manualOrderIds: string[],
  limit = 12,
): WheelItem[] {
  const pool = nextActionItems(items, 40)
  const byId = new Map(pool.map((i) => [i.id, i]))
  const seen = new Set<string>()
  const ordered: WheelItem[] = []

  for (const id of manualOrderIds) {
    const item = byId.get(id)
    if (item) {
      ordered.push(item)
      seen.add(id)
    }
  }
  for (const item of pool) {
    if (!seen.has(item.id)) ordered.push(item)
  }
  return ordered.slice(0, limit)
}

/** Reorder an id list: move `fromId` so it sits before `toId` (or at end if toId missing). */
export function moveIdBefore(
  ids: string[],
  fromId: string,
  toId: string | null,
): string[] {
  if (fromId === toId) return ids
  const without = ids.filter((id) => id !== fromId)
  if (!toId) return [...without, fromId]
  const idx = without.indexOf(toId)
  if (idx < 0) return [...without, fromId]
  return [...without.slice(0, idx), fromId, ...without.slice(idx)]
}

export function newId(): string {
  return `n_${crypto.randomUUID().slice(0, 10)}`
}

/** Flat list of every Asana process link with its wheel item */
export function allAsanaLinks(items: WheelItem[]) {
  return items.flatMap((item) =>
    (item.asanaLinks ?? []).map((link) => ({ item, link })),
  )
}

export function itemsMissingAsana(
  items: WheelItem[],
  onlyOpen = true,
): WheelItem[] {
  return items.filter((i) => {
    if (onlyOpen && i.status === 'complete') return false
    if (i.parentId === null) return false
    return !(i.asanaLinks && i.asanaLinks.length > 0)
  })
}

export function stamp(): string {
  return new Date().toISOString()
}
