// What each CRM Surface is, without its capabilities: key, name,
// description and suggested prompts. Kept apart from surfaces.ts so pages
// can show a Surface's prompts in an empty state without loading the SDK.
//
// Keys are stable: a new key is a new, empty Surface, so Features published
// on the old one would disappear.

type SurfaceInfo = {
  key: string
  name: string
  description: string
  promptList: { label: string; prompt: string }[]
}

const ACCOUNT_PANEL = {
  key: 'crm-account-panel',
  name: 'Account panel',
  description:
    'A narrow panel (about 360px wide) beside the account the user has open in a CRM. Features here are about that one account: its deals, contacts and notes. Get the account from watchCurrentAccount.',
  promptList: [
    {
      label: 'Days since last note',
      prompt:
        'Show how many days it has been since the last note on this account. Make it red after 14 days.',
    },
    {
      label: 'Deal checklist',
      prompt:
        "List this account's open deals with a button on each to move it to the next stage.",
    },
    {
      label: 'Quick call note',
      prompt:
        'A small form to log a call note on this account, with the last three notes under it.',
    },
  ],
} as const satisfies SurfaceInfo

const DASHBOARD_WIDGET = {
  key: 'crm-dashboard-widget',
  name: 'Dashboard widget',
  description:
    'A small tile (about 360 by 240px) on a CRM dashboard. Show one number, a short list or a small chart. Read only.',
  promptList: [
    {
      label: 'Closing this month',
      prompt:
        'Show the total value of my open deals expected to close this month, and how many there are.',
    },
    {
      label: 'Stuck deals',
      prompt:
        'List open deals that have been in the same stage for more than 21 days, longest first.',
    },
    {
      label: 'Win rate',
      prompt:
        'Show the win rate: won deals as a share of all won and lost deals, by count and by value.',
    },
  ],
} as const satisfies SurfaceInfo

const REPORTS = {
  key: 'crm-reports',
  name: 'Reports',
  description:
    "Full-page reports and tools on a CRM's Reports page, built on its accounts and deals. Features can move a deal's stage and add notes to accounts.",
  promptList: [
    {
      label: 'Pipeline by owner',
      prompt:
        'A table of open pipeline value by owner and stage, with totals for each row and column.',
    },
    {
      label: 'Accounts gone quiet',
      prompt:
        'List accounts with open deals and no note in the last 30 days, with a button to add a note to each.',
    },
    {
      label: 'Weighted forecast',
      prompt:
        'Forecast open deals by expected close month, weighted by stage: lead 10%, qualified 25%, proposal 50%, negotiation 75%.',
    },
  ],
} as const satisfies SurfaceInfo

const SURFACE_KEYS = [
  ACCOUNT_PANEL.key,
  DASHBOARD_WIDGET.key,
  REPORTS.key,
] as const

type SurfaceKey = (typeof SURFACE_KEYS)[number]

export type { SurfaceInfo, SurfaceKey }

export { ACCOUNT_PANEL, DASHBOARD_WIDGET, REPORTS, SURFACE_KEYS }
