/** Item lifecycle — what stage is this thought/work in? */
export type ItemStatus =
  | 'idea'
  | 'to_decide'
  | 'planned'
  | 'in_progress'
  | 'waiting'
  | 'complete'
  | 'on_hold'

export type Priority = 'low' | 'medium' | 'high' | 'critical'

export interface ItemLink {
  id: string
  label: string
  url: string
}

export interface ItemAttachment {
  id: string
  name: string
  /** URL or path reference — files stay external for V1 */
  ref: string
  note?: string
}

/**
 * Link from a TaskWheel item to documented work in Asana.
 * TaskWheel = picture of thinking. Asana = processes, procedures, playbooks.
 */
export type AsanaKind =
  | 'process'
  | 'procedure'
  | 'project'
  | 'task'
  | 'template'
  | 'section'

export interface AsanaProcessLink {
  id: string
  /** What Steve calls it here (e.g. "Magnificent 7 appointment SOP") */
  title: string
  /** Full Asana web URL (task, project, or section deep link) */
  url: string
  kind: AsanaKind
  projectGid?: string
  taskGid?: string
  workspaceGid?: string
  /** Optional note: which section, who owns the doc, etc. */
  note?: string
  addedAt: string
}

/**
 * One node on the TaskWheel.
 * Hierarchy: parentId → children. Unlimited depth.
 * Relationships: dependsOn (must finish first), relatedTo (associative).
 */
export interface WheelItem {
  id: string
  parentId: string | null
  title: string
  description: string
  notes: string
  status: ItemStatus
  priority: Priority
  dueDate: string | null
  owner: string
  links: ItemLink[]
  attachments: ItemAttachment[]
  /** Documented processes & procedures living in Asana */
  asanaLinks: AsanaProcessLink[]
  /** Item IDs that must complete before this one can proceed */
  dependsOn: string[]
  /** Soft associations (not hierarchy, not blockers) */
  relatedTo: string[]
  /** Sibling order under the same parent (0 = first) */
  order: number
  createdAt: string
  updatedAt: string
}

export const STATUS_META: Record<
  ItemStatus,
  { label: string; color: string; short: string; weight: number }
> = {
  idea: { label: 'Idea', color: '#8B5CF6', short: 'Idea', weight: 0 },
  to_decide: { label: 'To decide', color: '#F59E0B', short: 'Decide', weight: 15 },
  planned: { label: 'Planned', color: '#0060A8', short: 'Plan', weight: 30 },
  in_progress: { label: 'In progress', color: '#84C030', short: 'Doing', weight: 60 },
  waiting: { label: 'Waiting', color: '#64748B', short: 'Wait', weight: 55 },
  complete: { label: 'Complete', color: '#1F7D2A', short: 'Done', weight: 100 },
  on_hold: { label: 'On hold', color: '#94A3B8', short: 'Hold', weight: 40 },
}

/**
 * Main forward progression path (classic TaskWheel-style stepping).
 * waiting / on_hold branch back into the main path when advanced.
 */
export const STATUS_ADVANCE: Record<ItemStatus, ItemStatus> = {
  idea: 'to_decide',
  to_decide: 'planned',
  planned: 'in_progress',
  in_progress: 'complete',
  waiting: 'in_progress',
  on_hold: 'planned',
  complete: 'complete',
}

export const STATUS_RETREAT: Record<ItemStatus, ItemStatus> = {
  complete: 'in_progress',
  in_progress: 'planned',
  planned: 'to_decide',
  to_decide: 'idea',
  waiting: 'planned',
  on_hold: 'idea',
  idea: 'idea',
}

export const HYPERFOCUS_MAX = 3

export const PRIORITY_META: Record<Priority, { label: string; rank: number }> = {
  low: { label: 'Low', rank: 1 },
  medium: { label: 'Medium', rank: 2 },
  high: { label: 'High', rank: 3 },
  critical: { label: 'Critical', rank: 4 },
}

export const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, meta]) => ({
  value: value as ItemStatus,
  label: meta.label,
}))

export const PRIORITY_OPTIONS = Object.entries(PRIORITY_META).map(
  ([value, meta]) => ({
    value: value as Priority,
    label: meta.label,
  }),
)
