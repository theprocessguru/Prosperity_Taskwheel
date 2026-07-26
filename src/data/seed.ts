import type { WheelItem } from '../types'

const t = (iso: string) => iso

function item(
  partial: Omit<
    WheelItem,
    | 'links'
    | 'attachments'
    | 'asanaLinks'
    | 'dependsOn'
    | 'relatedTo'
    | 'description'
    | 'notes'
    | 'owner'
    | 'dueDate'
    | 'priority'
    | 'createdAt'
    | 'updatedAt'
  > &
    Partial<
      Pick<
        WheelItem,
        | 'description'
        | 'notes'
        | 'owner'
        | 'dueDate'
        | 'priority'
        | 'links'
        | 'attachments'
        | 'asanaLinks'
        | 'dependsOn'
        | 'relatedTo'
        | 'createdAt'
        | 'updatedAt'
      >
    >,
): WheelItem {
  const now = t('2026-07-26T08:00:00.000Z')
  return {
    description: '',
    notes: '',
    owner: 'Steve',
    dueDate: null,
    priority: 'medium',
    links: [],
    attachments: [],
    asanaLinks: [],
    dependsOn: [],
    relatedTo: [],
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}

/**
 * Sample map: The Prosperity Partnership as the root wheel.
 * Mirrors the brief's example structure so Steve can navigate immediately.
 */
export const SEED_ITEMS: WheelItem[] = [
  item({
    id: 'root',
    parentId: null,
    title: 'The Prosperity Partnership',
    description:
      'The overarching movement and operating system for local prosperity.',
    notes: 'Central subject. Everything else hangs off this.',
    status: 'in_progress',
    priority: 'critical',
    order: 0,
  }),
  item({
    id: 'blueprint',
    parentId: 'root',
    title: 'The Prosperity Blueprint',
    description: 'Franchise framework, rules, and design of the system.',
    status: 'in_progress',
    priority: 'critical',
    order: 0,
  }),
  item({
    id: 'ba',
    parentId: 'blueprint',
    title: 'Business Association',
    description: 'Local BA model — Crawley first, then franchise towns.',
    status: 'in_progress',
    priority: 'high',
    order: 0,
  }),
  item({
    id: 'app',
    parentId: 'blueprint',
    title: 'Prosperity App',
    description: 'The app people use. Engine underneath is Pulse.',
    status: 'in_progress',
    priority: 'high',
    order: 1,
  }),
  item({
    id: 'hub',
    parentId: 'blueprint',
    title: 'Prosperity Hub',
    description: 'Physical town-centre hub — presence, reception, routing.',
    status: 'planned',
    priority: 'high',
    order: 2,
  }),
  item({
    id: 'franchise',
    parentId: 'root',
    title: 'Franchise Model',
    description: 'How towns adopt Local BAF. Founder journey, kit, fees.',
    status: 'to_decide',
    priority: 'high',
    order: 1,
  }),
  item({
    id: 'funding',
    parentId: 'root',
    title: 'Funding',
    description: 'Membership, grants, sponsors, contracts — keep the lights on.',
    status: 'to_decide',
    priority: 'critical',
    order: 2,
  }),
  item({
    id: 'rollout',
    parentId: 'root',
    title: 'Rollout',
    description: 'Sequence: Crawley → Croydon → Brighton, then beyond.',
    status: 'planned',
    priority: 'high',
    order: 3,
  }),
  item({
    id: 'cba',
    parentId: 'ba',
    title: 'Crawley Business Association',
    description: 'Pilot town. Launch reference. Showroom for the franchise.',
    status: 'in_progress',
    priority: 'critical',
    order: 0,
  }),
  item({
    id: 'mag7',
    parentId: 'cba',
    title: 'Magnificent 7 seats',
    description: 'Appoint role leads — one of each specialism, max seven.',
    notes:
      'Link the Asana playbook for each seat here (process lives in Asana; picture lives on the wheel).',
    status: 'in_progress',
    priority: 'high',
    order: 0,
  }),
  item({
    id: 'print-partner',
    parentId: 'cba',
    title: 'Print partner (first)',
    description: 'Print first — all visible momentum depends on it.',
    status: 'waiting',
    priority: 'high',
    order: 1,
    dependsOn: [],
  }),
  item({
    id: 'pulse-v1',
    parentId: 'app',
    title: 'Pulse V1.0 scope',
    description:
      'Residents, businesses, groups register · events · search · connect.',
    status: 'in_progress',
    priority: 'critical',
    order: 0,
  }),
  item({
    id: 'taskwheel-v1',
    parentId: 'app',
    title: 'Prosperity TaskWheel (this tool)',
    description:
      'Personal visual planning for Steve — not the public Prosperity AI.',
    status: 'in_progress',
    priority: 'medium',
    order: 1,
  }),
  item({
    id: 'hub-site',
    parentId: 'hub',
    title: 'Identify town-centre unit',
    description: 'Shopfront as recruitment billboard before full open.',
    status: 'idea',
    priority: 'medium',
    order: 0,
  }),
  item({
    id: 'franchise-kit',
    parentId: 'franchise',
    title: 'Founder kit contents',
    description: 'What arrives working: domain, site, Asana, Pulse, GHL last.',
    status: 'to_decide',
    priority: 'high',
    order: 0,
  }),
  item({
    id: 'membership-model',
    parentId: 'funding',
    title: 'Membership pricing',
    description: 'Tiers + founding offer pattern (e.g. 8020RULE).',
    status: 'planned',
    priority: 'high',
    order: 0,
  }),
]

export const STORAGE_KEY = 'prosperity-taskwheel-v3'
