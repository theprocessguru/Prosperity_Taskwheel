import type { WheelItem } from '../types'
import { childrenOf, getItem, newId, stamp } from './tree'

export type ClipboardMode = 'cut' | 'copy'

/** One parked circle (plus everything that was under it) */
export interface ClipboardEntry {
  id: string
  mode: ClipboardMode
  /** Human label for the tray */
  title: string
  /** Full subtree. Root has parentId null in the snapshot. */
  nodes: WheelItem[]
  parkedAt: string
}

/** Collect item + all descendants (depth-first), preserving relative structure */
export function extractSubtree(
  items: WheelItem[],
  rootId: string,
): WheelItem[] | null {
  const root = getItem(items, rootId)
  if (!root) return null

  const result: WheelItem[] = []
  const walk = (id: string) => {
    const node = getItem(items, id)
    if (!node) return
    result.push(structuredClone(node))
    for (const c of childrenOf(items, id)) {
      walk(c.id)
    }
  }
  walk(rootId)

  // Snapshot root as detached
  if (result[0]) {
    result[0] = { ...result[0], parentId: null }
  }
  return result
}

/**
 * Clone a subtree with brand-new IDs (for copy-paste).
 * Remaps parentId, dependsOn, relatedTo within the subtree.
 */
export function cloneSubtreeWithNewIds(
  nodes: WheelItem[],
  newParentId: string | null,
): WheelItem[] {
  if (nodes.length === 0) return []

  const idMap = new Map<string, string>()
  for (const n of nodes) {
    idMap.set(n.id, newId())
  }

  const now = stamp()
  const rootOldId = nodes[0].id

  return nodes.map((n) => {
    const newIdForNode = idMap.get(n.id)!
    const isRoot = n.id === rootOldId
    const parentId = isRoot
      ? newParentId
      : n.parentId
        ? (idMap.get(n.parentId) ?? newParentId)
        : newParentId

    return {
      ...n,
      id: newIdForNode,
      parentId,
      dependsOn: n.dependsOn
        .map((d) => idMap.get(d))
        .filter((d): d is string => !!d),
      relatedTo: n.relatedTo
        .map((d) => idMap.get(d))
        .filter((d): d is string => !!d),
      links: n.links.map((l) => ({ ...l, id: newId() })),
      attachments: n.attachments.map((a) => ({ ...a, id: newId() })),
      asanaLinks: (n.asanaLinks ?? []).map((a) => ({
        ...a,
        id: newId(),
      })),
      createdAt: now,
      updatedAt: now,
    }
  })
}

/**
 * Reattach a cut subtree under newParentId (keeps original IDs).
 */
export function reattachSubtree(
  nodes: WheelItem[],
  newParentId: string | null,
  orderStart: number,
): WheelItem[] {
  if (nodes.length === 0) return []
  const now = stamp()
  const rootId = nodes[0].id

  return nodes.map((n) => {
    if (n.id === rootId) {
      return {
        ...n,
        parentId: newParentId,
        order: orderStart,
        updatedAt: now,
      }
    }
    return { ...n, updatedAt: now }
  })
}

export function subtreeSize(nodes: WheelItem[]): number {
  return nodes.length
}
