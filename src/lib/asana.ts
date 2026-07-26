import type { AsanaKind, AsanaProcessLink } from '../types'
import { newId } from './tree'

/**
 * Parse common Asana web URLs into structured fields.
 * Supports classic /0/ and new /1/ workspace URL shapes.
 */
export function parseAsanaUrl(raw: string): {
  url: string
  kind: AsanaKind
  projectGid?: string
  taskGid?: string
  workspaceGid?: string
} | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  let url: URL
  try {
    url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^www\./, '')
  if (host !== 'app.asana.com' && host !== 'asana.com') {
    return null
  }

  // Normalise to https://app.asana.com/...
  const path = url.pathname.replace(/\/+$/, '')
  const parts = path.split('/').filter(Boolean)

  let workspaceGid: string | undefined
  let projectGid: string | undefined
  let taskGid: string | undefined
  let kind: AsanaKind = 'task'

  // /1/{workspace}/project/{project}/task/{task}
  // /1/{workspace}/project/{project}
  // /0/{project}/{task}
  // /0/{project}
  if (parts[0] === '1' && parts[1]) {
    workspaceGid = parts[1]
    const projectIdx = parts.indexOf('project')
    const taskIdx = parts.indexOf('task')
    if (projectIdx >= 0 && parts[projectIdx + 1]) {
      projectGid = parts[projectIdx + 1]
      kind = 'project'
    }
    if (taskIdx >= 0 && parts[taskIdx + 1]) {
      taskGid = parts[taskIdx + 1]
      kind = 'task'
    }
  } else if (parts[0] === '0') {
    if (parts[1]) projectGid = parts[1]
    if (parts[2] && /^\d+$/.test(parts[2])) {
      taskGid = parts[2]
      kind = 'task'
    } else if (projectGid) {
      kind = 'project'
    }
  }

  const clean = `https://app.asana.com${path}${url.search}`

  return {
    url: clean,
    kind,
    projectGid,
    taskGid,
    workspaceGid,
  }
}

export function isAsanaUrl(raw: string): boolean {
  return parseAsanaUrl(raw) !== null
}

export function asanaKindLabel(kind: AsanaKind): string {
  switch (kind) {
    case 'process':
      return 'Process'
    case 'procedure':
      return 'Procedure'
    case 'project':
      return 'Project'
    case 'task':
      return 'Task'
    case 'template':
      return 'Template'
    case 'section':
      return 'Section'
    default:
      return kind
  }
}

/** Build a process link from a pasted URL + human title. */
export function buildAsanaLink(
  url: string,
  title: string,
  kindOverride?: AsanaKind,
  note?: string,
): AsanaProcessLink | null {
  const parsed = parseAsanaUrl(url)
  if (!parsed) return null
  return {
    id: newId(),
    title: title.trim() || defaultTitle(parsed.kind, kindOverride),
    url: parsed.url,
    kind: kindOverride ?? (parsed.kind === 'project' ? 'process' : parsed.kind),
    projectGid: parsed.projectGid,
    taskGid: parsed.taskGid,
    workspaceGid: parsed.workspaceGid,
    note: note?.trim() || undefined,
    addedAt: new Date().toISOString(),
  }
}

function defaultTitle(parsedKind: AsanaKind, override?: AsanaKind): string {
  const k = override ?? parsedKind
  if (k === 'process') return 'Asana process'
  if (k === 'procedure') return 'Asana procedure'
  if (k === 'project') return 'Asana project'
  if (k === 'template') return 'Asana template'
  return 'Asana task'
}

export const ASANA_KIND_OPTIONS: { value: AsanaKind; label: string; hint: string }[] =
  [
    {
      value: 'process',
      label: 'Process',
      hint: 'End-to-end documented process (how work runs)',
    },
    {
      value: 'procedure',
      label: 'Procedure',
      hint: 'Step-by-step how-to under a process',
    },
    {
      value: 'project',
      label: 'Project',
      hint: 'Asana project board / container',
    },
    {
      value: 'task',
      label: 'Task',
      hint: 'Single Asana task with the write-up',
    },
    {
      value: 'template',
      label: 'Template',
      hint: 'Reusable playbook / task template',
    },
    {
      value: 'section',
      label: 'Section',
      hint: 'Section inside a project',
    },
  ]
