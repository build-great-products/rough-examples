// What each HR Surface is, without its capabilities: key, name,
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

const LEAVE_CHECKS = {
  key: 'hr-leave-checks',
  name: 'Leave request checks',
  description:
    'A narrow column (about 340px wide) beside the leave request form in an HR app. Features here check the request as the user fills it in, from watchDraftLeaveRequest, and show warnings or helpful facts. They can read the draft but not change or submit it.',
  promptList: [
    {
      label: 'Balance check',
      prompt:
        'Show my leave balance before and after this request, and a clear warning if it would go below zero.',
    },
    {
      label: 'Who else is away',
      prompt:
        'List teammates already away on the dates I picked, and warn me when two or more overlap.',
    },
    {
      label: 'Notice check',
      prompt:
        'Warn me when annual leave starts in less than 14 days, and say how many days of notice I am giving.',
    },
  ],
} as const satisfies SurfaceInfo

const SHIFT_CHECKS = {
  key: 'hr-shift-checks',
  name: 'Timesheet checks',
  description:
    'A narrow column (about 340px wide) beside the form where a user logs a shift in an HR app. Features here check the shift against the pay rules as it is typed, from watchDraftShift. They can read the draft but not change or submit it.',
  promptList: [
    {
      label: 'Pay rule checks',
      prompt:
        'Check this shift against each pay rule (break, rest between shifts, longest shift, overtime) and show a pass or a warning for each.',
    },
    {
      label: 'Week so far',
      prompt:
        'Show my paid hours this week with this shift added, as a bar against the ordinary hours limit.',
    },
    {
      label: 'Late hours',
      prompt:
        'Show how many hours of this shift are paid the late rate, and from what time.',
    },
  ],
} as const satisfies SurfaceInfo

const DASHBOARD_WIDGET = {
  key: 'hr-dashboard-widget',
  name: 'Dashboard widget',
  description:
    'A small tile (about 360 by 240px) on the home page of an HR app. Show one number, a short list or a small chart. Read only.',
  promptList: [
    {
      label: 'Who’s away this week',
      prompt:
        'List who is away this week at each site, with the days they are out.',
    },
    {
      label: 'Waiting for me',
      prompt:
        'Show how many leave requests are waiting for my decision, and the oldest one.',
    },
    {
      label: 'My upcoming leave',
      prompt: 'Show my next approved or pending leave and how many days it is.',
    },
  ],
} as const satisfies SurfaceInfo

const APPROVALS = {
  key: 'hr-approvals',
  name: 'Approvals',
  description:
    'The Approvals page of an HR app, full width, where a manager decides leave requests. Features here can approve or decline requests (check canDecide) and open a person’s profile with openEmployee.',
  promptList: [
    {
      label: 'Approval queue',
      prompt:
        'List pending leave requests I can decide, oldest first, with the balance left and who else is away, and buttons to approve or decline with a reason.',
    },
    {
      label: 'Team calendar',
      prompt:
        'A calendar of the next four weeks showing who is away each day, with pending requests shown lighter.',
    },
    {
      label: 'Balance problems',
      prompt:
        'List pending requests that would take someone’s balance below zero, with a button to decline each with a reason.',
    },
  ],
} as const satisfies SurfaceInfo

const EMPLOYEE_PANEL = {
  key: 'hr-employee-panel',
  name: 'Profile panel',
  description:
    'A narrow panel (about 340px wide) beside a person’s profile in an HR app. Features here are about that one person. Get them from watchCurrentEmployee. Balances and hours are null for people the user does not look after.',
  promptList: [
    {
      label: 'Leave at a glance',
      prompt:
        'Show this person’s annual and personal leave balances and their next leave.',
    },
    {
      label: 'Hours this week',
      prompt:
        'Show how many hours this person has worked this week against 38 ordinary hours.',
    },
    {
      label: 'Time at Brambleway',
      prompt:
        'Show how long this person has worked here, and their next work anniversary.',
    },
  ],
} as const satisfies SurfaceInfo

const SURFACE_KEYS = [
  LEAVE_CHECKS.key,
  SHIFT_CHECKS.key,
  DASHBOARD_WIDGET.key,
  APPROVALS.key,
  EMPLOYEE_PANEL.key,
] as const

type SurfaceKey = (typeof SURFACE_KEYS)[number]

export type { SurfaceInfo, SurfaceKey }

export {
  APPROVALS,
  DASHBOARD_WIDGET,
  EMPLOYEE_PANEL,
  LEAVE_CHECKS,
  SHIFT_CHECKS,
  SURFACE_KEYS,
}
